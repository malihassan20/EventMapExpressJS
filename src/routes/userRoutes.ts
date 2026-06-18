import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { validateBody, validateParams } from "../middleware/validate";
import { createUserSchema, userIdSchema } from "../schema/userSchema";
import { getUserById, getCacheStats, clearCache, addUser} from "../services/userServices";

export const userRouter = Router();

let totalRejected = 0;

const burstLimiter = rateLimit({
    windowMs: 10_000, // 10 seconds
    max: 5, // limit each IP to 5 requests per 10 seconds

    standardHeaders: true,
    legacyHeaders: false,

    handler: (_req, res) => {
        // Increment total rejected count when burst limit is exceeded
        totalRejected++;

        res.status(429).json({
            error: "Burst limit exceeded. Max 5 requests per 10 seconds.",
        });
    },
});

const minuteLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    max: 10,

    standardHeaders: true,
    legacyHeaders: false,

    handler: (_req, res) => {
        totalRejected++;

        res.status(429).json({
            error: "Rate limit exceeded. Max 10 requests per minute.",
        });
    },
});

userRouter.use("/users", burstLimiter);
userRouter.use("/users", minuteLimiter);

userRouter.get("/users/:id", validateParams(userIdSchema), async (req: Request, res: Response) => {

        const id = Number(req.params.id);

        const user = await getUserById(id);

        if (!user) {
            return res.status(404).json({
                error: `User with id ${id} not found`,
            });
        }

        return res.json(user);
    }
);

userRouter.post( "/users",validateBody(createUserSchema),(req: Request, res: Response) => {
        
        const { id, name, email } = req.body;
        const newUser = { id, name, email };

        addUser(newUser);

        return res.status(201).json({
            message: "User created and cached.",
            user: newUser,
        });

    }
);

userRouter.delete("/cache", (_req: Request, res: Response) => {
    clearCache();

    return res.json({
        message: "Cache cleared successfully.",
    });
});

userRouter.get("/cache-status", (_req: Request, res: Response) => {
    const stats = getCacheStats();

    return res.json({
        cache: {
            size: stats.size,
            hits: stats.hits,
            misses: stats.misses,
            avgResponseTimeMs: stats.avgResponseTimeMs,
            totalRequests: stats.totalRequests,
        },
        queue: {
            pendingTasks: stats.pendingTasks,
            runningTasks: stats.runningTasks,
            completedTasks: stats.completedTasks,
        },
        rateLimiter: {
            totalRejected,
        },
    });
});