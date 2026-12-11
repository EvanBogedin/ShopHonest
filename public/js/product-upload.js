document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector(".upload-form");

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // Prevent default form submission behavior

        // Get form data
        const productName = document.getElementById("product-name").value.trim();
        const description = document.getElementById("product-description").value.trim();
        const details = document.getElementById("product-details").value.trim();
        const price = parseFloat(document.getElementById("product-price").value);
        const imageFile = document.getElementById("product-image").files[0];

        if (!productName || !description || !details || isNaN(price) || !imageFile) {
            alert("Please fill in all fields and upload an image.");
            return;
        }

        // Convert image to Base64 for storage
        const imageBase64 = await toBase64(imageFile);

        const productData = {
            name: productName,
            description: description,
            details: details,
            price: price,
            image: imageBase64,
        };

        try {
            const backendURL = "http://localhost:8000"; //"https://name-of-project.onrender.com

            const response = await fetch(`${backendURL}/createProduct`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(productData),
            });

            if (response.ok) {
                alert("Product uploaded successfully!");
                form.reset(); // Clear form after successful upload
            } else {
                const errorData = await response.json();
                alert(`Failed to upload product: ${errorData.error || "Unknown error"}`);
            }
        } catch (error) {
            console.error("Error uploading product:", error);
            alert("An error occurred while uploading the product.");
        }
    });

    // Function to convert image file to Base64
    function toBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result);
            reader.onerror = (error) => reject(error);
        });
    }
});
