const express = require("express");
const cors = require("cors");
const app = express();
const path = require("path");
const dotenv = require("dotenv");
const fs = require("fs");
const { spawn } = require("child_process");
const database = require("../DataBase/MongoDBCloud");
const jwt = require("jsonwebtoken");

// Increase payload size for larger uploads
//app.use(express.json({ limit: "50mb" }));
//app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Confirm that the .env file exists
if (!fs.existsSync(".env")) {
  console.error(
    "ERROR: Missing .env file, meaning that no environment variables are defined. Exiting program..."
  );
  process.exit(1);
}

// Enable parsing of JSON request bodies
app.use(express.json());

// Enable parsing plain text request bodies
app.use(express.text());

// Enable CORS for all routes
app.use(cors());

// Enable Middleware to serve frontend files
let PORT;
dotenv.config();
process.env.STATUS === "production"
  ? (PORT = process.env.PROD_PORT)
  : (PORT = process.env.DEV_PORT);
console.log("Status: " + process.env.STATUS);
app.use(express.static(path.join(__dirname, "../public")));

// Middleware to verify JWT (json web token)
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Extract the token

  if (!token) return res.status(401).send("Access denied. No token provided.");

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).send("Invalid token.");
    req.user = user; // Attach the user info to the request object
    next(); // Proceed to the next middleware or route handler
  });
}

//----------------------------------------------------
//                      CREATE
//----------------------------------------------------

app.post("/createUser", async (req, res) => {
  try {
    const userObject = req.body;
    const result = await database.createUser(userObject);
    res.status(201).json(result);
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/createProduct", async (req, res) => {
  try {
    console.log("Received product upload request:", req.body); // Debugging
    await database.createProduct(req.body);
    res.status(201).json({ message: "Product created successfully!" });
  } catch (error) {
    console.error("Error saving product:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/createReview", async (req, res) => {
  try {
    const reviewObject = req.body;
    // Call the AI to get the honesty score using a promise
    await ai(reviewObject.review)
      // Once the promise is resolved, set the honesty score in the review object
      .then((result) => {
        reviewObject.honesty_score = result;
        console.log(reviewObject)
      })
      .catch((error) => {
        console.error("Error running AI:", error);
        res
          .status(500)
          .json({ error: "Internal Server Error: The AI is not working" });
      });
    await database.createReview(reviewObject);
    res.status(201).json({ message: "Review created successfully!" });
  } catch (error) {
    console.error("Error creating review:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

//------------------------------------------------------------------
//                             READ
//------------------------------------------------------------------

app.get("/search", async (req, res) => {
  try {
    const searchObject = req.body;
    const result = await database.searchBarQuery(
      searchObject.query,
      searchObject.tags,
      searchObject.offset,
      searchObject.numOfResults
    );
    res.status(200).json(result);
  } catch (error) {
    console.error("Error searching:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const loginObject = req.body;
    const result = await database.login(loginObject.name, loginObject.password);
    if (result){
      const token = jwt.sign(
        { username: loginObject.name, id: result.userId },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );

      res.status(200).json({ token, message: "Login successful!" });
    }
    else{

      res.status(200).json(result);
    }
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/getReviews", async (req, res) => {
  try {
    const productIdString = req.body;
    const result = await database.readReviews(productIdString);
    res.status(200).json(result);
  } catch (error) {
    console.error("Error getting reviews:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/getProductById", async (req, res) => {
  try {
    const productIdString = req.body;
    const result = await database.readProduct(productIdString);
    res.status(200).json(result);
  } catch (error) {
    console.error("Error getting product by ID:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/getAllProducts", async (req, res) => {
  try {
    const result = await database.readAllProducts();
    res.status(200).json(result);
  } catch (error) {
    console.error("Error getting product by ID:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

//-----------------------------------------------------------------
//                            UPDATE
//-----------------------------------------------------------------

app.put("/updateReviewLikes", async (req, res) => {
  try {
    const { reviewID, UserID } = req.body;

    if (!reviewID || !UserID) {
      return res.status(400).json({ error: "Invalid input" });
    }

    await database.updateReviewLikes(reviewID, UserID);
    res.status(200).json({ message: "Review likes updated successfully!" });
  } catch (error) {
    console.error("Error updating review likes:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.put("/updateReviewDislikes", async (req, res) => {
  try {
    const { reviewID, UserID } = req.body;

    if (!reviewID || !UserID) {
      return res.status(400).json({ error: "Invalid input" });
    }

    await database.updateReviewDislikes(reviewID, UserID);
    res.status(200).json({ message: "Review dislikes updated successfully!" });
  } catch (error) {
    console.error("Error updating review dislikes:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.put("/updateProduct", async (req, res) => {
  try {
    const productObject = req.body;
    await database.updateProduct(
      productObject.productId,
      productObject.updateProduct
    );
    res.status(200).json({ message: "Product updated successfully!" });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

//-----------------------------------------------------------------
//                            DELETE
//-----------------------------------------------------------------

app.delete("/deleteProduct/:id", async (req, res) => {
  try {
    const productId = req.params.id;
    await database.deleteProduct(productId);
    res
      .status(200)
      .json({ message: `Product with ID ${productId} has been deleted` });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.delete("/deleteReview/:id", async (req, res) => {
  try {
    const reviewId = req.params.id;
    await database.deleteReview(reviewId);
    res
      .status(200)
      .json({ message: `Review with ID ${reviewId} has been deleted` });
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.delete("/deleteUser/:id", async (req, res) => {
  try {
    const userId = req.params.id;
    await database.deleteUser(userId);
    res
      .status(200)
      .json({ message: `User with ID ${userId} has been deleted` });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

//-----------------------------------------------------------------
//                              AI
//-----------------------------------------------------------------
const ai = (review, rating = 5) => {
  return new Promise((resolve, reject) => {
    // get the path to the python executable from the virtual environment
    // and determine the correct directory name based on the operating system
    const pythonPath = path.join(
      __dirname,
      "../python-env",
      process.platform === "win32" ? "Scripts" : "bin",
      process.platform === "win32" ? "python.exe" : "python"
    );
    //get the path to the ai.py script
    const scriptPath = path.join(__dirname, "ai.py");

    //spawn a new python process executing the ai.py script
    const pythonProcess = spawn(pythonPath, [scriptPath, review, rating]);

    let aiResult = 0.0;

    //handle the output of the python process
    pythonProcess.stdout.on("data", (data) => {
      console.log(`AI result: ${data.toString()}`);
      aiResult = data.toString();
    });

    // handle the error output of the python process
    pythonProcess.stderr.on("data", (data) => {
      console.error(`stderr: ${data}`);
    });

    pythonProcess.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`Python process exited with code ${code}`));
      } else {
        aiResult = aiResult.replace(/[\r\n]/g, "");
        resolve(aiResult);
      }
    });
  });
};

/*
ai("Perfect", 5)
  .then((result) => {
  //console.log(result);
  })
  .catch((error) => {
    console.error("Error running AI:", error);
  });
*/

// Server setup
/* 
app.listen(PORT, () => {
  console.log(
    `Server running in ${process.env.STATUS} mode, listening on http://localhost:${PORT}`
  );
});*/

app.listen(PORT, '10.0.0.20', () => {
  console.log(`Server running in ${process.env.STATUS} mode, listening on http://10.0.0.20:${PORT}`);
});


