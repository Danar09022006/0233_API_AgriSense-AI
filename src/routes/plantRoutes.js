import { Router } from 'express';
import {
  getPlants,
  getPlantById,
  createPlant,
  updatePlant,
  deletePlant,
} from '../controllers/plantController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getPlants);
router.get('/:id', getPlantById);
router.post('/', createPlant);
router.put('/:id', updatePlant);
router.delete('/:id', deletePlant);

export default router;
