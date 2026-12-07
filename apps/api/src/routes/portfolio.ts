import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Lease } from "../models/Lease.js";
import { Reminder } from "../models/Reminder.js";
import { AuditEvent } from "../models/AuditEvent.js";
import { optimisticTenantUpdateFilter } from "../optimistic-update.js";
import { requireAuth, requireOrganizationRole } from "../middleware/auth.js";

export const portfolioRouter = Router();
portfolioRouter.use(requireAuth);

portfolioRouter.get("/organizations/:organizationId/portfolio/summary", requireOrganizationRole(), async (req, res, next) => {
  try {
    const organizationId = new mongoose.Types.ObjectId(req.membership!.organizationId);
    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ninetyDays = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    const [facets, openReminders, overdueReminderCount] = await Promise.all([
      Lease.aggregate([
        { $match: { organizationId } },
        { $facet: {
          statusCounts: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          expiringCount: [
            { $match: { status: "active", endDate: { $gte: now, $lte: thirtyDays } } },
            { $count: "count" }
          ],
          expiringSoon: [
            { $match: { status: "active", endDate: { $gte: now, $lte: thirtyDays } } },
            { $sort: { endDate: 1 } }, { $limit: 10 },
            { $project: { leaseReference: 1, title: 1, endDate: 1, status: 1 } }
          ],
          upcomingCriticalDates: [
            { $unwind: "$criticalDates" },
            { $match: { "criticalDates.date": { $gte: now, $lte: ninetyDays } } },
            { $sort: { "criticalDates.date": 1 } }, { $limit: 20 },
            { $project: { leaseReference: 1, title: 1, date: "$criticalDates.date", kind: "$criticalDates.kind", description: "$criticalDates.description" } }
          ],
          overdueObligationCount: [
            { $unwind: "$obligations" },
            { $match: { "obligations.dueDate": { $lt: now }, "obligations.status": { $in: ["open", "in_progress"] } } },
            { $count: "count" }
          ],
          overdueObligations: [
            { $unwind: "$obligations" },
            { $match: { "obligations.dueDate": { $lt: now }, "obligations.status": { $in: ["open", "in_progress"] } } },
            { $sort: { "obligations.dueDate": 1 } }, { $limit: 20 },
            { $project: { leaseReference: 1, title: 1, dueDate: "$obligations.dueDate", description: "$obligations.description", status: "$obligations.status" } }
          ]
        } }
      ]),
      Reminder.countDocuments({ organizationId, status: "open" }),
      Reminder.countDocuments({ organizationId, status: "open", dueAt: { $lt: now } })
    ]);
    const result = facets[0] ?? { statusCounts: [], expiringCount: [], expiringSoon: [], upcomingCriticalDates: [], overdueObligationCount: [], overdueObligations: [] };
    const counts = Object.fromEntries(result.statusCounts.map((item: { _id: string; count: number }) => [item._id, item.count]));
    res.json({
      generatedAt: now.toISOString(),
      totals: { leases: Object.values(counts).reduce((sum: number, value: any) => sum + value, 0), active: counts.active ?? 0, draft: counts.draft ?? 0, expiringIn30Days: result.expiringCount[0]?.count ?? 0, openReminders, overdueReminders: overdueReminderCount, overdueObligations: result.overdueObligationCount[0]?.count ?? 0 },
      statusCounts: counts,
      expiringSoon: result.expiringSoon,
      upcomingCriticalDates: result.upcomingCriticalDates,
      overdueObligations: result.overdueObligations
    });
  } catch (error) { next(error); }
});

const createReminder = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1000).optional(),
  dueAt: z.string().datetime({ offset: true }).transform(value => new Date(value)),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  leaseId: z.string().refine(mongoose.isValidObjectId).optional()
});
const updateReminder = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().max(1000).optional(),
  dueAt: z.string().datetime({ offset: true }).transform(value => new Date(value)).optional(),
  priority: z.enum(["low", "normal", "high"]).optional(),
  status: z.enum(["open", "completed", "dismissed"]).optional()
}).refine(value => Object.keys(value).length > 0);

const reminderView = (item: any) => ({
  id: String(item._id), leaseId: item.leaseId ? String(item.leaseId) : null,
  title: item.title, description: item.description, dueAt: item.dueAt,
  priority: item.priority, status: item.status, createdAt: item.createdAt, updatedAt: item.updatedAt
});

portfolioRouter.get("/organizations/:organizationId/reminders", requireOrganizationRole(), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const filter: Record<string, unknown> = { organizationId: req.membership!.organizationId };
    if (["open", "completed", "dismissed"].includes(String(req.query.status))) filter.status = String(req.query.status);
    const [items, total] = await Promise.all([
      Reminder.find(filter).sort({ status: 1, dueAt: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      Reminder.countDocuments(filter)
    ]);
    res.json({ items: items.map(reminderView), total, page, limit });
  } catch (error) { next(error); }
});

portfolioRouter.post("/organizations/:organizationId/reminders", requireOrganizationRole("owner", "admin", "lease_manager"), async (req, res, next) => {
  try {
    const data = createReminder.parse(req.body);
    if (data.leaseId) {
      const lease = await Lease.findOne({ _id: data.leaseId, organizationId: req.membership!.organizationId }).select("_id");
      if (!lease) return res.status(422).json({ error: { code: "INVALID_LEASE", message: "The linked lease must belong to this organization." } });
    }
    const reminder = await Reminder.create({ ...data, organizationId: req.membership!.organizationId, createdBy: req.auth!.userId, updatedBy: req.auth!.userId });
    await AuditEvent.create({ organizationId: req.membership!.organizationId, actorUserId: req.auth!.userId, action: "reminder.created", targetType: "reminder", targetId: String(reminder._id), metadata: { priority: reminder.priority, dueAt: reminder.dueAt } });
    res.status(201).json({ reminder: reminderView(reminder) });
  } catch (error) { next(error); }
});

portfolioRouter.patch("/organizations/:organizationId/reminders/:reminderId", requireOrganizationRole("owner", "admin", "lease_manager"), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.reminderId)) return res.status(400).json({ error: { code: "INVALID_REMINDER", message: "Invalid reminder identifier." } });
    const data = updateReminder.parse(req.body);
    const reminder = await Reminder.findOne({ _id: req.params.reminderId, organizationId: req.membership!.organizationId });
    if (!reminder) return res.status(404).json({ error: { code: "REMINDER_NOT_FOUND", message: "Reminder not found." } });
    const updated = await Reminder.findOneAndUpdate(
      optimisticTenantUpdateFilter(String(reminder._id), String(req.membership!.organizationId), reminder.updatedAt),
      { $set: { ...data, updatedBy: req.auth!.userId } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(409).json({ error: { code: "REMINDER_CHANGED_CONCURRENTLY", message: "The reminder changed while this update was being processed. Reload it and retry." } });
    await AuditEvent.create({ organizationId: req.membership!.organizationId, actorUserId: req.auth!.userId, action: "reminder.updated", targetType: "reminder", targetId: String(updated._id), metadata: { changedFields: Object.keys(data), status: updated.status } });
    res.json({ reminder: reminderView(updated) });
  } catch (error) { next(error); }
});

export default portfolioRouter;
