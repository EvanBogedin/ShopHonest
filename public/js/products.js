// use this url to test the code
// http://localhost:8000/html/products.html?id=67d22e7feb455f208c0ff665

function goToProduct(id) {
  const baseUrl = "/html/single-product-page.html";
  const fullUrl = `${baseUrl}?id=${id}`;
  window.location.href = fullUrl;
}

const getProductById = async () => {
  // Make a fetch request to the specified URL
  await fetch("/getAllProducts")
    // When the response is received, convert it to text
    .then((response) => response.text())
    // When the text data is received, use it to populate the webpage
    .then((data) => {
      populateWebPage(JSON.parse(data));
      //console.log(data);
    })
    .catch((error) => {
      console.error("Error:", error);
    });
};

const populateWebPage = (AllProducts) => {
  const productContainer = document.getElementById("product-list");
  console.log(productContainer);

  for (const product of AllProducts) {
    const { image, name, price, _id } = product;

    const productCard = `<div class="group" id = ${_id}>
      <a href="/html/single-product-page.html?id=${_id}">
        <img class="clothing-item" src=${image} />
        <div class="description">
          <p>${name}</p>
          <p>$${price}</p>
        </div>
      </a>
      </div>`;

    productContainer.innerHTML += productCard;
  }

  const allProductElements = document.getElementsByClassName("group");

  for (const product of allProductElements) {
    product.addEventListener("click", function () {
      goToProduct(product.id);
    });
  }
};

getProductById();
