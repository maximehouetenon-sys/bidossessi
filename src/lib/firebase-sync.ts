import { db as firestoreDb } from "./firebase";
import { collection, doc, setDoc, getDoc, getDocs, updateDoc } from "firebase/firestore";

export async function syncOrderToFirebase(orderNumber: string, orderData: Record<string, unknown>) {
  try {
    const ref = doc(firestoreDb, "orders", orderNumber);
    await setDoc(ref, {
      ...orderData,
      syncedAt: new Date().toISOString(),
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn("Firebase sync warning (fallback local):", err);
    return false;
  }
}

export async function syncUserToFirebase(userId: string | number, userData: Record<string, unknown>) {
  try {
    const ref = doc(firestoreDb, "users", String(userId));
    await setDoc(ref, {
      ...userData,
      syncedAt: new Date().toISOString(),
    }, { merge: true });
    return true;
  } catch (err) {
    console.warn("Firebase user sync warning:", err);
    return false;
  }
}