import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { BalanceAuditTrail } from './balance-audit-trail.entity';
import { BalanceConflict } from './balance-conflict.entity';

@Entity('time_off_balances')
@Index(['employeeId', 'locationId', 'balanceType'], { unique: true })
@Index(['employeeId'])
@Index(['locationId'])
export class TimeOffBalance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 50 })
  employeeId!: string;

  @Column({ type: 'varchar', length: 50 })
  locationId!: string;

  @Column({ type: 'varchar', length: 50 })
  balanceType!: string; // e.g., 'vacation', 'sick', 'personal'

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number; // Current balance in days

  @Column({ type: 'datetime', nullable: true })
  lastSyncedAt!: Date;

  @Column({ type: 'varchar', length: 20, default: 'LOCAL' })
  lastSyncSource!: 'HCM' | 'LOCAL'; // Source of last update

  @Column({ type: 'integer', default: 0 })
  version!: number; // For optimistic locking

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => BalanceAuditTrail, (audit) => audit.balance, { cascade: true })
  auditTrail!: BalanceAuditTrail[];

  @OneToMany(() => BalanceConflict, (conflict) => conflict.balance, { cascade: true })
  conflicts!: BalanceConflict[];
}
