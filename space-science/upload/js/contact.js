
document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("contactForm");
    const status = document.getElementById("formStatus");

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const contactData = {
            name: document.getElementById("name").value,
            email: document.getElementById("email").value,
            message: document.getElementById("message").value
        };

        status.textContent = "Sending message...";

        try {
            const response = await fetch("/api/contact", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(contactData)
            });

            if (!response.ok) {
                throw new Error("Unable to send message");
            }

            status.textContent = "Message sent successfully!";

            form.reset();

        } catch (error) {
            status.textContent = "Failed to send message. Please try again.";
            console.error(error);
        }
    });

});
