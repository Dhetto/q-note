import { Router } from "express";
import { userController } from "../controllers/userController.js";

const router = Router();

router.get("/students", userController.listStudents);
router.get("/teachers", userController.listTeachers);
router.get("/teachers/:teacherId/students", userController.listTeacherStudents);
router.get("/users", userController.getUsers);
router.post("/users", userController.createUser);
router.get("/users/:userId", userController.getUser);
router.get("/users/:userId/student-config", userController.getStudentConfig);
router.put("/users/:userId", userController.updateUser);
router.patch("/users/:userId", userController.updateUser);
router.patch("/users/:userId/student-config", userController.updateStudentConfig);
router.delete("/users/:userId", userController.deleteUser);
router.get("/users/:userId/roles", userController.getUserRoles);
router.post("/users/:userId/roles", userController.assignRoles);
router.get("/user_roles", userController.getUserRoles);
router.get("/student_profiles", userController.getStudentProfile);
router.get("/student_profiles/:userId", userController.getStudentProfile);
router.get("/teacher_profiles", userController.getTeacherProfile);
router.get("/teacher_profiles/:userId", userController.getTeacherProfile);

export default router;
