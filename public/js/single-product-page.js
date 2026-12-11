// use this url to test the code
// http://localhost:8000/html/single-product-page.html?id=67d22e7feb455f208c0ff665

const getProductById = async (id) => {
  // Make a fetch request to the specified URL
  await fetch("/getProductById", {
    method: "POST", // Specify the request method
    headers: {
      "Content-Type": "text/plain",
    },
    body: id,
  })
    // When the response is received, convert it to text
    .then((response) => response.text())
    // When the text data is received, use it to populate the webpage
    .then((data) => {
      populateWebPage(JSON.parse(data));
    })
    .catch((error) => {
      console.error("Error:", error);
    });
};

const getReviewsById = async (id) => {
  // Make a fetch request to the specified URL
  await fetch("/getReviews", {
    method: "POST", // Specify the request method
    headers: {
      "Content-Type": "text/plain",
    },
    body: id,
  })
    // When the response is received, convert it to text
    .then((response) => response.text())
    // When the text data is received, use it to populate the webpage
    .then((data) => {
      populateWebPageWithReviews(JSON.parse(data));
    })
    .catch((error) => {
      console.error("Error:", error);
    });
};

const populateWebPage = (dataObject) => {
  const { description, price, image, sale_price, name } = dataObject[0];
  const discElements = document.getElementsByClassName("description");
  const imageElement = document.getElementById("image");
  const titleElement = document.getElementById("title");
  const priceElement = document.getElementById("price");
  //const salePriceElement = document.getElementById("sale_price");

  discElements[0].innerHTML = description;
  priceElement.innerHTML = `$${price}`;
  imageElement.src = image;
  //salePriceElement.innerHTML = `$${sale_price}`;
  titleElement.innerHTML = name;
};

const populateWebPageWithReviews = (Reviews) => {
  //console.log(Reviews);
  const reviewsContainer = (document.getElementsByClassName("product-reviews"))[0];
  reviewsContainer.innerHTML = ""; // Clear previous reviews

  for (const reviewObject of Reviews) {
    const { name, review, date, honesty_score } = reviewObject;

    const new_honesty_score = Math.round(honesty_score * 100); // Convert to percentage
    // Set the color based on the honesty score
    const red = Math.round(255 * (1 - honesty_score));
    const green = Math.round(255 * (honesty_score));
    const color = `rgb(${red}, ${green}, 64)`

    const reviewCard = 
          `<div class="review">
            <div class="review-header">
              <p class="reviewer">${name}</p>
              <div class="spam-score-container">
                <span>Honesty Score:</span>
                <div class="spam-score-circle" style="border: 2px solid ${color}; color: ${color};">${new_honesty_score}%</div>
              </div>
            </div>
            <p class="date">${date}</p>
            <p class="text">
              ${review}
            </p>
          </div>`
    reviewsContainer.innerHTML = reviewsContainer.innerHTML + reviewCard;
  }
}
 
//function for getting data from url
const getQueryParam = (name) => {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(name);
};

//makes sure that the page is loaded before running the code
document.addEventListener("DOMContentLoaded", async function () {
  document
    .getElementById("review-button")
    .addEventListener("click", function () {
      document.querySelector(".review-container").classList.add("show");
    });

  //document
  //  .getElementById("cancel-review-button")
  //  .addEventListener("click", function () {
  //    document.querySelector(".review-container").classList.remove("show");
  //  });

  const id = getQueryParam("id");
  if (id) {
    await getProductById(id);
    await getReviewsById(id);
  }
});
