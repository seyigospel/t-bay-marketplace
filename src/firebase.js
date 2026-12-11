
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB5X3IOe5EWVtPUj9gl2MT95PHQC6459g0",
  authDomain: "t-bay-marketplace.firebaseapp.com",
  projectId: "t-bay-marketplace",
  storageBucket: "t-bay-marketplace.firebasestorage.app",
  messagingSenderId: "536898671666",
  appId: "1:536898671666:web:7aa691dc2d8850f874982b"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
