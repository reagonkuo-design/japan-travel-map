/* 會員登入與雲端行程的 Firebase 部分。打包：esbuild tools/member.src.js --bundle --minify --format=iife --define:EMU=false --outfile=fb.js */
import {initializeApp} from 'firebase/app';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged,deleteUser,reauthenticateWithPopup,connectAuthEmulator,signInWithCredential} from 'firebase/auth';
import {getFirestore,collection,doc,setDoc,deleteDoc,getDocs,onSnapshot,connectFirestoreEmulator} from 'firebase/firestore';
window.JPFire=cfg=>{const app=initializeApp(cfg),au=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence],popupRedirectResolver:browserPopupRedirectResolver}),db=getFirestore(app),G=()=>{const g=new GoogleAuthProvider;g.setCustomParameters({prompt:'select_account'});return g},col=()=>collection(db,'members',au.currentUser.uid,'trips');
 if(EMU){connectAuthEmulator(au,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080)}
 return {on:f=>onAuthStateChanged(au,f),login:()=>EMU?signInWithCredential(au,GoogleAuthProvider.credential(JSON.stringify({sub:window.EMUID||'a1',email:(window.EMUID||'a1')+'@example.com',email_verified:true,name:'測試會員'}))):signInWithPopup(au,G()),out:()=>signOut(au),
  watch:(f,e)=>onSnapshot(col(),s=>f(s.docs.map(d=>({id:d.id,...d.data()}))),e),
  put:(id,v)=>setDoc(doc(col(),id),v),
  async wipe(){if(!EMU)await reauthenticateWithPopup(au.currentUser,G());const s=await getDocs(col());await Promise.all(s.docs.map(d=>deleteDoc(d.ref)));await deleteUser(au.currentUser)}}};
