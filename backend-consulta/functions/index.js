'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {handler}=require('./consulta.js');
initializeApp();
exports.consultaMovil=onRequest({region:'us-central1',cors:true},handler({auth:getAuth(),db:getFirestore()}));
