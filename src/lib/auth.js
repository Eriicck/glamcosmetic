import { getAuth } from 'firebase/auth';
import { app } from './firebaseApp';

// Sesión del panel de administración (siempre ligada a la app de GLAM).
// Los correos de Firebase (p. ej. "restablecer contraseña") se envían en español.
export const getAppAuth = () => {
  const auth = getAuth(app);
  auth.languageCode = 'es';
  return auth;
};
