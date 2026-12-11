document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");

    form.addEventListener("submit", async (event) => {
        event.preventDefault(); 

       
        const name = document.getElementById("name").value.trim();
        const password = document.getElementById("password").value;

        
        if (!name || !password) {
            alert("Please fill in all fields.");
            return;
        }

        const loginData = {
            name: name,
            password: password
        };

        try {
            const backendURL = "http://localhost:8000"; //"https://name-of-project.onrender.com

            const response = await fetch(`${backendURL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(loginData)
            });

            if (response.ok) {
                const data = await response.json();
                alert("Login successful!");

                
                if (data.token) {
                    localStorage.setItem("authToken", data.token);

                    console.log("Auth Token:", localStorage.getItem("authToken"));
                }

                
                window.location.href = "../../index.html";
            } else {
                const errorData = await response.json();
                alert(`Login failed: ${errorData.error || "Invalid credentials"}`);
            }
        } catch (error) {
            console.error("Error logging in:", error);
            alert("An error occurred while logging in.");
        }
    });
});