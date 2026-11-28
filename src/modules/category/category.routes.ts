import express, { Router } from 'express';
import { CategoryControler } from './category.controller';
import auth, { UserRole } from '../../middleware/auth';

const router = express.Router();

router.post("/", auth(UserRole.ADMIN), CategoryControler.createCategory)

export const CategoryRouter: Router = router;



