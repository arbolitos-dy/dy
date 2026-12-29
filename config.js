window.CONFIG = {
  // Esta clave es visible en el navegador. Restríngela por HTTP referrer y por YouTube Data API v3.
  youtube: { apiKey: 'AIzaSyCZ0gYXSfxjru99X7_WEnlmLTf2AivKIbQ' },
  nombres: { el: 'Él', ella: 'Ella' },
  // Cada mes se cierra y abre el siguiente en esta fecha.
  // 'fin' usa el último día del mes (incluye correctamente los años bisiestos).
  apertura: {
    '01': 31, '02': 'fin', '03': 31, '04': 30, '05': 31, '06': 30,
    '07': 31, '08': 31, '09': 25, '10': 31, '11': 27, '12': 25
  },
  // Mes en modo prueba ('02' = febrero). Deja '' para apagarlo.
  prueba: '12',
  correos: { el: 'el@nosotros.example', ella: 'ella@nosotros.example' },
  firebase: {
  apiKey: "AIzaSyDV06d1IHIKn43AUV8Sr2EWCfi_EDF-tdA",
  authDomain: "arbolitos-e2c31.firebaseapp.com",
  projectId: "arbolitos-e2c31",
  storageBucket: "arbolitos-e2c31.firebasestorage.app",
  messagingSenderId: "1037002136314",
  appId: "1:1037002136314:web:4520bc476919da94378743"
}
};
