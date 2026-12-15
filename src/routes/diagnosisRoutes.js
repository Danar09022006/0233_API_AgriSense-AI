import { Router } from 'express';
import {
  getDiagnoses,
  scanPlantDisease,
  verifyDiagnosis,
  deleteDiagnosis,
} from '../controllers/diagnosisController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getDiagnoses);
router.post('/scan', scanPlantDisease);
router.patch('/:id/verify', authorizeRoles('admin'), verifyDiagnosis);
router.delete('/:id', deleteDiagnosis);

export default router;
