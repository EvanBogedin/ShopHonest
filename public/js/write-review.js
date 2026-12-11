document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("review-form");
    
    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // Prevent default form submission

        const name = document.getElementById("name").value.trim();
        const date = document.getElementById("date").value;
        const review = document.getElementById("review").value.trim();
        const product_id = new URLSearchParams(window.location.search).get("id");

        if (!name || !date || !review) {
            alert("Please fill out all fields.");
            return;
        }

        const reviewData = { name, date, review, product_id };

        try {
            const backendURL = "http://localhost:8000";//"https://name-of-project.onrender.com
            
            const response = fetch(`${backendURL}/createReview`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(reviewData),
            });

            window.location.href = `single-product-page.html?id=${product_id}`; // Redirect to the product page

        } catch (error) {
            console.error("Error submitting review:", error);
            alert("An error occurred.");
        }
    });
});

document.addEventListener("DOMContentLoaded", function () {
    const dateInput = document.getElementById("date");
    const today = new Date().toISOString().split("T")[0]; // Get today's date in YYYY-MM-DD format

    dateInput.value = today; // Set default value
    dateInput.min = today; // Restrict past dates
    dateInput.max = today; // Restrict future dates
});