import { Router } from "express";
import auth, { UserRole } from "../../middleware/auth.js";
import { AdminController } from "./admin.controller.js";

const router = Router();

// Every route in this router requires ADMIN role
router.use(auth(UserRole.ADMIN));

router.get("/stats", AdminController.getStats);
router.get("/users", AdminController.getUsers);
router.patch("/users/:id", AdminController.updateUserStatus);
router.get("/bookings", AdminController.getBookings);

router.post("/categories", AdminController.createCategory);
router.put("/categories/:id", AdminController.updateCategory);
router.delete("/categories/:id", AdminController.deleteCategory);

export const adminRouter = router;