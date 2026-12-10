
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';

import { User } from './User';

@Entity('tasks')
@Index(['userId'])
export class Task {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ length: 150 })
    title!: string;

    @Column({ type: 'text', nullable: true })
    description!: string | null;

    @Column({
        type: 'varchar',
        length: 20,
        default: 'Medium',
    })
    priority!: 'Low' | 'Medium' | 'High';

    @Column({ type: 'date' })
    dueDate!: string;

    @Column({
        type: 'varchar',
        length: 100,
        nullable: true,
    })
    assignedTo!: string | null;

    @Column({
        type: 'varchar',
        length: 20,
        default: 'Pending',
    })
    status!: 'Pending' | 'Done';

    @Column({ default: false })
    disabled!: boolean;

    // The database owner of this task
    @Column()
    userId!: number;

    @ManyToOne(() => User, {
        nullable: false,
        onDelete: 'CASCADE',
    })
    @JoinColumn({ name: 'userId' })
    user!: User;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
