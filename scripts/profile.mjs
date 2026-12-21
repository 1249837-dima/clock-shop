import { api, notifyShop, returnPath } from "./account-client.mjs";

const guest=document.querySelector("[data-account-guest]");
const member=document.querySelector("[data-account-member]");
const form=document.querySelector("[data-account-form]");
const status=document.querySelector("[data-account-status]");
const modes=[...document.querySelectorAll("[data-mode]")];
let mode="login";

function show(email) {
  guest.hidden=Boolean(email);
  member.hidden=!email;
  member.querySelector("[data-account-email]").textContent=email ?? "";
}
for(const button of modes) {
  button.addEventListener("click",()=>{
    mode=button.dataset.mode;
    for(const choice of modes) choice.setAttribute("aria-pressed",String(choice===button));
    form.elements.password.autocomplete=mode==="register" ? "new-password" : "current-password";
    form.querySelector("button").textContent=mode==="register" ? "Создать аккаунт" : "Войти";
    status.textContent="";
  });
}
form.addEventListener("submit",async(event)=>{
  event.preventDefault();
  const button=form.querySelector("button");
  button.disabled=true;
  status.textContent="";
  try {
    const {email}=await api(mode,Object.fromEntries(new FormData(form)));
    form.reset();
    notifyShop();
    if(new URLSearchParams(location.search).has("next")) location.assign(returnPath(location.search));
    else show(email);
  } catch(error) {
    status.textContent=error.message;
  } finally {
    button.disabled=false;
  }
});
document.querySelector("[data-account-logout]").addEventListener("click",async()=>{
  try {
    await api("logout",{});
    show(null);
    notifyShop();
    form.elements.email.focus();
  } catch(error) {
    status.textContent=error.message;
  }
});
try {
  const {email}=await api("session");
  show(email);
} catch {
  status.textContent="Запустите локальный сервер, чтобы пользоваться профилем.";
}
