const { MongoClient, ServerApiVersion, ObjectId, Binary } = require("mongodb");
require("dotenv").config();
const uri = `mongodb+srv://${process.env.dbUsername}:${process.env.dbPassword}@${process.env.clusterName}.ktlh3.mongodb.net/?retryWrites=true&w=majority${process.env.appName}`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Reusable function to connect to the database
const connectToDatabase = async () => {
  try {
    await client.connect();
    return client.db(process.env.dbName);
  } catch (err) {
    console.error("Error connecting to database:", err);
    throw err;
  }
};

// For testing if you can connect to the database
const ping = async () => {
  try {
    const db = await connectToDatabase();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

//----------------------------------------------------
//                      CREATE
//----------------------------------------------------

const createDocument = async (collectionName, document) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection(collectionName);
    const result = await collection.insertOne(document);
    //console.log("Inserted document:", result);
    return result;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const createUser = async (newUser) => {
  try {
    const db = await connectToDatabase();
    const usersCollection = db.collection("Users");

    const isUserNameTaken = await usersCollection.findOne({
      name: newUser.username,
    });
    const isEmailTaken = await usersCollection.findOne({
      email: newUser.email,
    });

    if (isUserNameTaken || isEmailTaken) {
      console.log("Username or email taken");
      return { msg: "Username or email taken" };
    } else {
      const result = await createDocument("Users", newUser);
      return result;
    }
  } catch (err) {
    console.error("Error creating user:", err);
    throw err;
  }
};

const createProduct = async (newProduct) => {
  return await createDocument("Products", newProduct);
};

const createReview = async (newReview) => {
  newReview.product_id = new ObjectId(newReview.product_id);
  return await createDocument("Reviews", newReview);
};

//------------------------------------------------------------------
//                             READ
//------------------------------------------------------------------

const readDocument = async (
  collectionName,
  fieldName,
  fieldValue,
  offset = 0,
  numOfResults = 512
) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection(collectionName);
    const query = { [fieldName]: fieldValue };
    //console.log("Query:", query);
    const cursor = collection.find(query).skip(offset).limit(numOfResults);
    const results = await cursor.toArray();
    //console.log("Retrieved documents:", results[0]);
    return results;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const searchBarQuery = async (
  search = {}, // {} will display all products
  selectTags = null,
  offset,
  numOfResults
) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection("Products");
    let query = { name: [search], tags: { $in: selectTags } };
    if (selectTags === null) {
      query = { name: [search] };
    }
    const cursor = collection.find(query).skip(offset).limit(numOfResults);
    const results = await cursor.toArray();
    return results;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const login = async (username, password) => {
  try {
    const resulting_user = (await readDocument("Users", "name", username))[0];
    if (resulting_user && resulting_user.password === password) {
      console.log("Login successfull");
      return { msg: "Login successfull", userId: resulting_user._id };
    } else {
      console.log("Login failed");
      return { msg: "Login failed", userId: null };
    }
  } catch (err) {
    console.error("Error logging in:", err);
    throw err;
  }
};

const readReviews = async (productID) => {
  return await readDocument("Reviews", "product_id", new ObjectId(productID));
};

const readProduct = async (productID) => {
  return await readDocument("Products", "_id", new ObjectId(productID));
};

const readAllProducts = async () => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection("Products");
    const cursor = collection.find();
    const results = await cursor.toArray();
    return results;
  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
  }
};

//-----------------------------------------------------------------
//                            UPDATE
//-----------------------------------------------------------------

const updateField = async (
  collectionName,
  fieldName,
  newFieldValue,
  fieldID
) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection(collectionName);
    const query = { _id: fieldID };
    const result = await collection.updateOne(query, {
      $set: { [fieldName]: newFieldValue },
    });
    return result;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const replaceDocument = async (
  collectionName,
  fieldName,
  fieldValue,
  newDocument
) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection(collectionName);
    const query = { [fieldName]: fieldValue };
    const result = await collection.replaceOne(query, newDocument);
    return result;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const updateReviewHonestyScore = async (reviewID, newHonestyScore) => {
  return await updateField(
    "Reviews",
    "honesty_score",
    newHonestyScore,
    new ObjectId(reviewID)
  );
};

const updateReviewLikes = async (reviewID, UserID) => {
  const reviewIDObject = new ObjectId(reviewID);
  const UserIDObject = new ObjectId(UserID);

  try {
    const resulting_review = (
      await readDocument("Reviews", "_id", reviewIDObject)
    )[0];
    const usersWhoLiked = resulting_review.users_who_liked;

    if (usersWhoLiked.includes(UserIDObject)) {
      return false;
    } else {
      const updatedUsersWhoLiked = [...usersWhoLiked, UserIDObject];
      await updateField(
        "Reviews",
        "users_who_liked",
        updatedUsersWhoLiked,
        reviewIDObject
      );
      return true;
    }
  } catch (err) {
    console.error("Error updating review likes:", err);
    throw err;
  }
};

const updateReviewDislikes = async (reviewID, UserID) => {
  const reviewIDObject = new ObjectId(reviewID);
  const UserIDObject = new ObjectId(UserID);
  try {
    const resulting_review = (
      await readDocument("Reviews", "_id", reviewIDObject)
    )[0];
    const usersWhoDisliked = resulting_review.users_who_disliked;

    if (usersWhoDisliked.includes(UserIDObject)) {
      return false;
    } else {
      const updatedUsersWhoDisliked = [...usersWhoDisliked, UserIDObject];
      await updateField(
        "Reviews",
        "users_who_disliked",
        updatedUsersWhoDisliked,
        reviewIDObject
      );
      return true;
    }
  } catch (err) {
    console.error("Error updating review dislikes:", err);
    throw err;
  }
};

const updateProduct = async (productID, updatedProduct) => {
  return await replaceDocument(
    "Products",
    "_id",
    new ObjectId(productID),
    updatedProduct
  );
};

//------------------------------------------------------------------
//                           DELETE
//------------------------------------------------------------------

const deleteData = async (collectionName, fieldID) => {
  try {
    const db = await connectToDatabase();
    const collection = db.collection(collectionName);
    const query = { _id: fieldID };
    const result = await collection.deleteOne(query);
    return result;
  } catch (err) {
    console.error(err);
  } finally {
    // Ensures that the client will close when you finish/error
    await client.close();
  }
};

const deleteProduct = async (productID) => {
  return await deleteData("Products", new ObjectId(productID));
};

const deleteReview = async (reviewID) => {
  return await deleteData("Reviews", new ObjectId(reviewID));
};

const deleteUser = async (userID) => {
  return await deleteData("Users", new ObjectId(userID));
};

module.exports = {
  createUser, //tested
  createProduct, //tested
  createReview, //tested
  readReviews, //tested
  readProduct, //tested
  readAllProducts, //tested
  login, //tested
  searchBarQuery,
  updateProduct,
  updateReviewHonestyScore,
  updateReviewLikes,
  updateReviewDislikes,
  deleteProduct,
  deleteReview,
  deleteUser,
};
