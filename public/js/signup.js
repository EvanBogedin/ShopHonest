document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("create-account-form");

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); // Prevent default form submission behavior

        // Get form data
        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirm-password").value;
        const email = document.getElementById("email").value.trim();
        const subscribe = document.getElementById("subscribe").checked;

        // Basic validation
        if (!username || !password || !confirmPassword || !email) {
            alert("Please fill in all required fields.");
            return;
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }

        const userData = {
            username: username,
            password: password,
            email: email,
            subscribe: subscribe,
        };

        try {
            const backendURL = "http://localhost:8000";//"https://name-of-project.onrender.com
            
            const response = await fetch(`${backendURL}/createUser`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(userData),
            });

            if (response.ok) {
                alert("Account created successfully!");
                form.reset(); // Clear form after successful submission
                window.location.href = "login.html"; // Redirect to login page
            } else {
                const errorData = await response.json();
                alert(`Failed to create account: ${errorData.error || "Unknown error"}`);
            }
        } catch (error) {
            console.error("Error creating account:", error);
            alert("An error occurred while creating the account.");
        }
    });
});
