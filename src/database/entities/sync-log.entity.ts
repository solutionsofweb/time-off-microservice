import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity('sync_logs')
@Index(['syncType', 'status'])
@Index(['employeeId'])
@Index(['startedAt'])
export class SyncLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'varchar',
    length: 20,
  })
  syncType!: 'real_time' | 'batch';

  @Column({ type: 'varchar', length: 50, nullable: true })
  employeeId!: string; // null for batch syncs

  @Column({
    type: 'varchar',
    length: 20,
  })
  status!: 'success' | 'partial_failure' | 'failure';

  @Column({ type: 'text', nullable: true })
  errorMessage!: string;

  @Column({ type: 'integer', default: 0 })
  recordsProcessed!: number;

  @Column({ type: 'integer', default: 0 })
  recordsFailed!: number;

  @Column({ type: 'text', nullable: true })
  failedRecords!: string; // JSON string of failed records

  @Column({ type: 'integer', nullable: true })
  durationMs!: number; // Duration in milliseconds

  @CreateDateColumn()
  startedAt!: Date;

  @Column({ type: 'datetime', nullable: true })
  completedAt!: Date;

  @Column({ type: 'text', nullable: true })
  metadata!: string; // JSON string for additional context
}
