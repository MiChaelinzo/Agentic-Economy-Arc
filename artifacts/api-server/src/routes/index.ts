import { Router, type IRouter } from "express";
import healthRouter from "./health";
import nanopaymentsRouter from "./nanopayments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(nanopaymentsRouter);

export default router;
