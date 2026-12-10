import express, { Router } from 'express';
import { CategoryControler } from './category.controller.js';
import auth, { UserRole } from '../../middleware/auth.js';

const router = express.Router();

// router.get("/", auth(UserRole.ADMIN, UserRole.TUTOR, UserRole.STUDENT), CategoryControler.getAllCategory) // i made this for login user only but it is not importent

router.get("/", CategoryControler.getAllCategory)
router.get("/:id", CategoryControler.getCategoryById)

router.post("/", auth(UserRole.ADMIN), CategoryControler.createCategory)

router.delete("/:id", auth(UserRole.ADMIN), CategoryControler.deleteCategory)

router.patch("/:id", auth(UserRole.ADMIN), CategoryControler.updateCategory)

export const CategoryRouter: Router = router;



