// Cairo timezone utilities (Africa/Cairo)
export const getCairoTime = (date: Date = new Date()): Date => {
  const formatter = new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return new Date(formatter.format(date));
};

export const formatCairoTime = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const formatCairoDate = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
};

export const formatCairoTimeShort = (date: Date = new Date()): string => {
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (hours < 1) {
    return "منذ قليل";
  } else if (hours < 24) {
    return `منذ ${hours} ساعة`;
  } else if (days === 1) {
    return "منذ يوم";
  } else if (days < 7) {
    return `منذ ${days} أيام`;
  } else {
    return formatCairoDate(date);
  }
};
