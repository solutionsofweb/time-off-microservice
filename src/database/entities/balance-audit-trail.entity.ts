import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
} from 'typeorm';
import { TimeOffBalance } from './time-off-balance.entity';

@Entity('balance_audit_trails')
@Index(['balanceId', 'createdAt'])
@Index(['employeeId', 'createdAt'])
export class BalanceAuditTrail {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  balanceId!: string;

  @ManyToOne(() => TimeOffBalance, (balance) => balance.auditTrail, {
    onDelete: 'CASCADE',
  })
  balance!: TimeOffBalance;

  @Column({ type: 'varchar', length: 50 })
  employeeId!: string;

  @Column({ type: 'varchar', length: 50 })
  locationId!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  previousAmount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  newAmount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  changeAmount!: number; // previousAmount - newAmount

  @Column({
    type: 'varchar',
    length: 50,
  })
  changeReason!:
    | 'request_approval'
    | 'request_rejection'
    | 'hcm_sync'
    | 'manual_adjustment'
    | 'conflict_resolution';

  @Column({ type: 'varchar', length: 20 })
  sourceSystem!: 'ExampleHR' | 'HCM';

  @Column({ type: 'varchar', length: 50, nullable: true })
  actorId!: string; // User ID or system ID that made the change

  @Column({ type: 'text', nullable: true })
  metadata!: string; // JSON string for additional context

  @Column({ type: 'varchar', length: 255, nullable: true })
  relatedRequestId!: string; // Reference to TimeOffRequest if applicable

  @CreateDateColumn()
  createdAt!: Date;
}
