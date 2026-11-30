import { getAuth } from 'firebase/auth';
import { app } from './firebaseApp';

// Sesión del panel de administración (siempre ligada a la app de GLAM)
export const getAppAuth = () => getAuth(app);
