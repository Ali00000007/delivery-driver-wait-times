export const calculateWaitMinutes = (checkInTime: string, checkOutTime?: string | null): number | null => {
  if (!checkOutTime) return null;

  const inDate = new Date(checkInTime);
  const outDate = new Date(checkOutTime);

  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime())) {
    return null;
  }

  const diffMinutes = (outDate.getTime() - inDate.getTime()) / 60000;

  if (diffMinutes <= 0) return null;

  return diffMinutes;
};