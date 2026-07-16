  function logIn (){
        const email  = document.getElementById("email").value;
        const password  = document.getElementById("password").value;

        if(!email.endsWith("@gmail.com") || (password.trim().length < 1)){
            alert  ("password username validate!")
        }
        
        else{   
            window.location.href=("html/pos/dashboard.html");
        }
        return 0;
        }

    function signUp (){
        window.location.href="html/account/signUp.html";
        }
     