import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('time_off_requests')
@Index(['employeeId', 'status'])
@Index(['employeeId', 'startDate', 'endDate'])
@Index(['managerId', 'status'])
export class TimeOffRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  employeeId!: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  managerId!: string; // Manager ID for filtering manager's requests

  @Column({ type: 'date' })
  startDate!: string; // ISO 8601 format (YYYY-MM-DD)

  @Column({ type: 'date' })
  endDate!: string;

  @Column({ type: 'varchar', length: 50 })
  balanceType!: string; // e.g., 'vacation', 'sick', 'personal'

  @Column({ type: 'varchar', length: 50, nullable: true })
  locationId!: string; // Optional: location context

  @Column({
    type: 'varchar',
    length: 20,
    default: 'draft',
  })
  status!: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'cancelled';

  @Column({ type: 'varchar', length: 50, nullable: true })
  approvedBy!: string; // Manager ID who approved

  @Column({ type: 'text', nullable: true })
  approvalNotes!: string; // Notes from approver

  @Column({ type: 'text', nullable: true })
  rejectionReason!: string; // Reason for rejection

  @Column({ type: 'text', nullable: true })
  notes!: string; // Employee notes

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  daysRequested!: number; // Calculated days (for reference)

  @Column({ type: 'boolean', default: false })
  isHcmApproved!: boolean; // Whether HCM has confirmed the deduction

  @Column({ type: 'varchar', length: 255, nullable: true })
  hcmRequestId!: string; // HCM request ID for tracking

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
