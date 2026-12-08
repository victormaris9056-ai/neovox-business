import React from 'react';
import { CheckCircle2, Circle, Plus, UserPlus } from 'lucide-react';
import type {
  Branch,
  CurrencyCode,
  DepartmentName,
  StaffMember,
  StaffTask,
  UserRoleView,
} from '../types';
import { formatMoneyFromUsd, WORLDWIDE_TIMEZONES } from '../lib/currencies';

interface StaffTasksViewProps {
  staff: StaffMember[];
  tasks: StaffTask[];
  branches: Branch[];
  currency: CurrencyCode;
  roleView: UserRoleView;
  onAddStaff: (member: Omit<StaffMember, 'id' | 'ownerId'>) => Promise<void>;
  onAddTask: (task: Omit<StaffTask, 'id' | 'ownerId'>) => Promise<void>;
  onToggleTask: (taskId: string, nextStatus: 'pending' | 'done') => Promise<void>;
  onUpdateStaffStatus: (staffId: string, status: StaffMember['status']) => Promise<void>;
}

const DEPARTMENTS: DepartmentName[] = [
  'Sales',
  'Marketing',
  'Finance',
  'Operations',
  'Customer Service',
];

export const StaffTasksView: React.FC<StaffTasksViewProps> = ({
  staff,
  tasks,
  branches,
  currency,
  roleView,
  onAddStaff,
  onAddTask,
  onToggleTask,
  onUpdateStaffStatus,
}) => {
  const [showAddStaff, setShowAddStaff] = React.useState(false);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [role, setRole] = React.useState('Sales Associate');
  const [department, setDepartment] = React.useState<DepartmentName>('Sales');
  const [timezone, setTimezone] = React.useState(WORLDWIDE_TIMEZONES[0].timezone);
  const [branchId, setBranchId] = React.useState(branches[0]?.id || 'branch-1');

  const [taskTitle, setTaskTitle] = React.useState('');
  const [taskStaffId, setTaskStaffId] = React.useState(staff[0]?.id || '');
  const [taskPriority, setTaskPriority] = React.useState<'normal' | 'high'>('normal');
  const [taskDueDate, setTaskDueDate] = React.useState('Today, 17:00');

  React.useEffect(() => {
    if (!taskStaffId && staff.length > 0) setTaskStaffId(staff[0].id);
  }, [staff, taskStaffId]);

  React.useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === branchId)) {
      setBranchId(branches[0].id);
    }
  }, [branches, branchId]);

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const targetBranch = branches.find((b) => b.id === branchId) || branches[0];
    await onAddStaff({
      managerUid: targetBranch?.managerUid || '',
      branchId: targetBranch?.id || 'branch-1',
      name: name.trim(),
      email: email.trim(),
      role: role.trim() || 'Team Member',
      department,
      country: 'Worldwide',
      timezone,
      status: 'working',
      checkInTime: 'Just checked in',
      monthlySalesUsd: 0,
      tasksCompleted: 0,
    });
    setName('');
    setEmail('');
    setShowAddStaff(false);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === taskStaffId) || staff[0];
    if (!taskTitle.trim() || !member) return;
    await onAddTask({
      managerUid: member.managerUid || '',
      assigneeUid: member.staffUid || '',
      staffId: member.id,
      staffName: member.name,
      branchId: member.branchId,
      title: taskTitle.trim(),
      priority: taskPriority,
      status: 'pending',
      dueDate: taskDueDate.trim() || 'Today',
    });
    setTaskTitle('');
  };

  const staffSelf = staff[0];
  const visibleTasks =
    roleView === 'staff' && staffSelf
      ? tasks.filter((t) => t.staffId === staffSelf.id || t.staffName === staffSelf.name)
      : tasks;

  const getLocalTime = (tz: string) => {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return '--:--';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#E8E8ED]">
            {roleView === 'staff' ? 'My Assigned Tasks' : 'Staff, Attendance & Tasks'}
          </h2>
          <p className="text-sm text-[#94A3B8]">
            {roleView === 'staff'
              ? 'Mark completed tasks below. Company revenue and other branches remain restricted.'
              : 'Manage staff Worldwide across timezones, assign tasks, and track daily completion.'}
          </p>
        </div>

        {roleView !== 'staff' && (
          <button
            type="button"
            onClick={() => setShowAddStaff((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Staff Member</span>
            <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        )}
      </div>

      {showAddStaff && roleView !== 'staff' && (
        <form
          onSubmit={handleStaffSubmit}
          className="mercury-card rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="David Mensah"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="david@company.com"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Role</label>
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Store Supervisor"
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as DepartmentName)}
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1">Worldwide Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            >
              {WORLDWIDE_TIMEZONES.map((tz) => (
                <option key={tz.timezone} value={tz.timezone}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
          {branches.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1">Branch</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddStaff(false)}
              className="px-4 py-2 text-xs font-semibold text-[#94A3B8] hover:text-[#E8E8ED] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg mercury-btn cursor-pointer"
            >
              <span>Save Staff Member</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      )}

      {/* Tasks Assignment & List */}
      <div className="mercury-card rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#C0C0C8]/15">
          <div>
            <h3 className="font-display text-lg font-bold text-[#E8E8ED]">Task Checklist</h3>
            <p className="text-xs text-[#94A3B8]">
              {visibleTasks.filter((t) => t.status === 'done').length} of {visibleTasks.length} completed
            </p>
          </div>
        </div>

        {roleView !== 'staff' && staff.length > 0 && (
          <form onSubmit={handleTaskSubmit} className="mt-4 flex flex-col md:flex-row gap-3">
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Assign a task (e.g. Call 5 customers owing balances)"
              className="flex-1 px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg focus:outline-none focus:border-[#00E5FF]"
            />
            <select
              value={taskStaffId}
              onChange={(e) => setTaskStaffId(e.target.value)}
              className="px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'normal' | 'high')}
              className="px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg"
            >
              <option value="normal">Normal Priority</option>
              <option value="high">High Priority</option>
            </select>
            <input
              type="text"
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
              placeholder="Due today"
              className="w-36 px-3 py-2 text-sm bg-[#020617] text-[#E8E8ED] border border-[#C0C0C8]/15 rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold rounded-lg mercury-btn whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Assign Task</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </form>
        )}

        <div className="mt-4 divide-y divide-[#C0C0C8]/10">
          {visibleTasks.length === 0 ? (
            <p className="py-6 text-sm text-[#94A3B8] text-center">No tasks assigned yet.</p>
          ) : (
            visibleTasks.map((task) => {
              const isDone = task.status === 'done';
              return (
                <div
                  key={task.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-white/5 px-2 rounded-lg transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, isDone ? 'pending' : 'done')}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#94A3B8] hover:text-[#00E5FF] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div
                        className={`text-sm font-medium ${
                          isDone ? 'line-through text-[#94A3B8]' : 'text-[#E8E8ED]'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#94A3B8] flex flex-wrap items-center gap-2">
                        <span>{task.staffName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.dueDate}</span>
                        {task.priority === 'high' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#00E5FF] font-semibold">High Priority</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, isDone ? 'pending' : 'done')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                      isDone
                        ? 'border-[#00E5FF]/50 bg-[#2E5BFF]/15 text-[#00E5FF]'
                        : 'border-[#C0C0C8]/15 bg-[#020617] text-[#E8E8ED] hover:border-[#00E5FF]/50'
                    }`}
                  >
                    {isDone ? 'Done' : 'Mark Done'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Staff Attendance & Performance Table (Hidden in Staff Role View) */}
      {roleView !== 'staff' && (
        <div className="mercury-card rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#C0C0C8]/15">
            <h3 className="font-display text-lg font-bold text-[#E8E8ED]">
              Staff Performance &amp; Local Timezones
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C0C0C8]/15 text-xs font-semibold text-[#94A3B8] bg-[#020617]/60">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Location &amp; Local Time</th>
                  <th className="py-3 px-4">Attendance Today</th>
                  <th className="py-3 px-4 text-right">Tasks Done</th>
                  <th className="py-3 px-4 text-right">Monthly Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C0C0C8]/10 text-sm">
                {staff.map((member) => (
                  <tr key={member.id} className="hover:bg-white/5">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#E8E8ED]">{member.name}</div>
                      <div className="text-xs text-[#94A3B8]">
                        {member.role} · {member.email}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#94A3B8]">{member.department}</td>
                    <td className="py-3 px-4">
                      <div className="text-[#E8E8ED]">{member.country}</div>
                      <div className="text-xs font-mono-num text-[#94A3B8]">
                        {getLocalTime(member.timezone)} ({member.timezone})
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={member.status}
                        onChange={(e) =>
                          onUpdateStaffStatus(member.id, e.target.value as StaffMember['status'])
                        }
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md border bg-[#020617] cursor-pointer ${
                          member.status === 'working'
                            ? 'text-[#00E5FF] border-[#00E5FF]/40'
                            : member.status === 'late'
                            ? 'text-[#E8E8ED] border-[#C0C0C8]/30'
                            : 'text-red-400 border-red-400/40'
                        }`}
                      >
                        <option value="working">Working</option>
                        <option value="late">Late</option>
                        <option value="absent">Absent</option>
                      </select>
                      {member.checkInTime && (
                        <div className="text-[11px] font-mono-num text-[#94A3B8] mt-0.5">
                          {member.checkInTime}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-[#E8E8ED]">
                      {member.tasksCompleted}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#E8E8ED]">
                      {formatMoneyFromUsd(member.monthlySalesUsd, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
