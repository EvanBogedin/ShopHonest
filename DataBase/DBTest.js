const { MongoClient, ServerApiVersion, ObjectId, Binary } = require("mongodb");

const MongoDBCloud = require("./MongoDBCloud.js");

const testReview = {
  author_user_id: new ObjectId(),
  product_id: new ObjectId(),
  text: "This is a test Review sent from backend",
  rating: 5,
  users_who_liked: [new ObjectId()],
  users_who_disliked: [new ObjectId()],
  honesty_score: 75.5,
};

const testUser = {
  name: "From T. Backenderson3",
  email: "sent@from.backend3.com",
  password: "Pa$$w0rd99!!1!",
  product_history: [],
};

const testProduct = {
  name: "BackendTest",
  image: null,
  price: 24.99,
  discription: "this is a test",
  sale_price: 12.99,
  seller_user_id: new ObjectId(),
  tags: ["sale", "test", "from_back_end"],
};

//MongoDBCloud.createReview(testReview);
//MongoDBCloud.createUser(testUser);
//MongoDBCloud.createProduct(testProduct);

const asyncFunctionTester = async () => {
  /*if (await MongoDBCloud.login("Bob", "icecream99")) {
    console.log("Login Successful");
  } else {
    console.log("Login Failed");
  }*/
  const result = await MongoDBCloud.readReviews(
    new ObjectId("67944f7f53c480b554831228")
  );

  console.log(result);
};

asyncFunctionTester();
