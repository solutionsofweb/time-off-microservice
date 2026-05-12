import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
} from 'typeorm';
import { TimeOffBalance } from './time-off-balance.entity';

@Entity('balance_conflicts')
@Index(['balanceId', 'status'])
@Index(['conflictDetectedAt'])
export class BalanceConflict {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  balanceId!: string;

  @ManyToOne(() => TimeOffBalance, (balance) => balance.conflicts, {
    onDelete: 'CASCADE',
  })
  balance!: TimeOffBalance;

  @Column({ type: 'varchar', length: 50 })
  employeeId!: string;

  @Column({ type: 'varchar', length: 50 })
  locationId!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  localAmount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  hcmAmount!: number;

  @Column({ type: 'varchar', length: 50 })
  balanceType!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'pending_review',
  })
  status!: 'pending_review' | 'resolved' | 'ignored';

  @Column({ type: 'text', nullable: true })
  resolutionNotes!: string;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  resolutionMethod!: 'use_local' | 'use_hcm' | 'manual_override' | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  resolvedBy!: string; // Admin ID who resolved

  @CreateDateColumn()
  conflictDetectedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  resolvedAt!: Date;
}
