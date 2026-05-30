import { Router } from 'express';
import {
  getRacks,
  getUnassignedServers,
  mountServer,
  unmountServer,
  getStats,
  getPowerAnomalies,
  getServerPowerHistory
} from '../controllers/assetController';

const router = Router();

router.get('/racks', getRacks);
router.get('/servers/unassigned', getUnassignedServers);
router.post('/servers/:id/mount', mountServer);
router.post('/servers/:id/unmount', unmountServer);
router.get('/stats', getStats);
router.get('/power-anomalies', getPowerAnomalies);
router.get('/servers/:id/power-history', getServerPowerHistory);

export default router;
