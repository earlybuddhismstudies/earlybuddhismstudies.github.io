/* Shared Firebase authentication for the existing EBS project. No new service or rules. */
import {initializeApp,getApps,getApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
const config={apiKey:"AIzaSyA_xC9EKnjYa5MO1Jr04mOUXPuiyYVbpTM",authDomain:"early-buddhism-studies.firebaseapp.com",projectId:"early-buddhism-studies",storageBucket:"early-buddhism-studies.firebasestorage.app",messagingSenderId:"971498238940",appId:"1:971498238940:web:156fc46f66d00a2e54d519"};
export const auth=getAuth(getApps().some(app=>app.name==='[DEFAULT]')?getApp():initializeApp(config));
export {onAuthStateChanged};
