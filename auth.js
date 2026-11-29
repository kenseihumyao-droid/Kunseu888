/* NEBULA Trade — Authentication UI */
(function () {
    "use strict";

    document.addEventListener("DOMContentLoaded", function () {
        const auth = window.NebulaAuth;

        const loginForm = document.getElementById("loginForm");
        const registerForm = document.getElementById("registerForm");

        const loginTab = document.getElementById("tabLogin");
        const registerTab = document.getElementById("tabRegister");

        const authMsg = document.getElementById("authMsg");

        if (!auth || !loginForm || !registerForm) {
            console.error("NEBULA: Authentication elements missing.");
            return;
        }

        function message(text, error = true) {
            if (!authMsg) return;
            authMsg.textContent = text;
            authMsg.style.color = error ? "#ff647c" : "#64ffad";
        }

        function switchTab(register) {
            loginForm.hidden = register;
            registerForm.hidden = !register;

            loginTab?.classList.toggle("active", !register);
            registerTab?.classList.toggle("active", register);

            message("");
        }

        loginTab?.addEventListener("click", () => switchTab(false));
        registerTab?.addEventListener("click", () => switchTab(true));

        // LOGIN
        loginForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const username =
                document.getElementById("loginUser").value;

            const password =
                document.getElementById("loginPass").value;

            const button =
                loginForm.querySelector('[type="submit"]');

            if (!username.trim() || !password) {
                message("Enter your username and password.");
                return;
            }

            button.disabled = true;
            button.textContent = "Signing in...";

            try {
                const result = await auth.login(username, password);

                if (!result.ok) {
                    message(result.error);
                    return;
                }

                message("Login successful!", false);

                // app.js owns app initialization.
                if (typeof window.initApp === "function") {
                    window.initApp();
                } else {
                    message("App is not ready. Refresh the page.");
                }

            } catch (error) {
                console.error(error);
                message("Login failed. Please try again.");
            } finally {
                button.disabled = false;
                button.textContent = "Sign In";
            }
        });

        // REGISTER
        registerForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const username =
                document.getElementById("regUser").value;

            const password =
                document.getElementById("regPass").value;

            const confirm =
                document.getElementById("regPass2").value;

            const button =
                registerForm.querySelector('[type="submit"]');

            if (password !== confirm) {
                message("Passwords do not match.");
                return;
            }

            button.disabled = true;
            button.textContent = "Creating account...";

            try {
                const result = await auth.register(username, password);

                if (!result.ok) {
                    message(result.error);
                    return;
                }

                document.getElementById("loginUser").value = username;
                document.getElementById("loginPass").value = "";

                switchTab(false);
                message("Account created! Please sign in.", false);

            } catch (error) {
                console.error(error);
                message("Registration failed.");
            } finally {
                button.disabled = false;
                button.textContent = "Create Account";
            }
        });

        // Do not restore sessions or add logout listeners here.
        // app.js handles both.
    });
})();
