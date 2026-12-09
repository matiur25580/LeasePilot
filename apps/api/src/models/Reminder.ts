import mongoose, { Schema } from "mongoose";

const schema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
  leaseId: { type: Schema.Types.ObjectId, ref: "Lease", default: null },
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 180 },
  description: { type: String, trim: true, maxlength: 1000 },
  dueAt: { type: Date, required: true },
  priority: { type: String, enum: ["low", "normal", "high"], default: "normal" },
  status: { type: String, enum: ["open", "completed", "dismissed"], default: "open" },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

schema.index({ organizationId: 1, status: 1, dueAt: 1 });
schema.index({ organizationId: 1, leaseId: 1, dueAt: 1 });

export const Reminder = ((mongoose.models.Reminder as mongoose.Model<any> | undefined) ?? mongoose.model<any>("Reminder", schema)) as unknown as mongoose.Model<any>;
