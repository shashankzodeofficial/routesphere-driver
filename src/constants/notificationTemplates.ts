export interface NotificationTemplate {
  sms: string;
  whatsapp: string;
  push_title: string;
  push_body: string;
}

export const NOTIFICATION_TEMPLATES: Record<string, NotificationTemplate> = {
  rider_started: {
    sms: 'Hi {customer_name}, your RouteSphere delivery (#{tracking_number}) is on the way! Your rider {driver_name} has started the route. Track your order at routesphere.io/track/{tracking_number}',
    whatsapp: 'Hi *{customer_name}* 👋\n\nYour delivery *#{tracking_number}* is on the way!\n\n🚴 Rider: *{driver_name}*\n📦 Items: {item_count}\n\nTrack live: routesphere.io/track/{tracking_number}',
    push_title: 'Delivery on the way!',
    push_body: 'Your rider {driver_name} has started the route for order #{tracking_number}.',
  },
  rider_arriving: {
    sms: 'Hi {customer_name}, your RouteSphere rider {driver_name} is arriving shortly for order #{tracking_number}. Please be available at {address}.',
    whatsapp: 'Hi *{customer_name}* 📍\n\nYour rider *{driver_name}* is *arriving in ~10 minutes* for order *#{tracking_number}*.\n\nPlease be available at:\n{address}',
    push_title: 'Rider arriving soon!',
    push_body: '{driver_name} is ~10 minutes away. Please be ready at your door.',
  },
  delivery_completed: {
    sms: 'Your RouteSphere order #{tracking_number} has been successfully delivered. Thank you for choosing RouteSphere!',
    whatsapp: '✅ *Delivered!*\n\nHi *{customer_name}*, your order *#{tracking_number}* has been delivered successfully.\n\nThank you for choosing RouteSphere! 🙏',
    push_title: 'Package delivered ✅',
    push_body: 'Order #{tracking_number} has been delivered. Tap to view proof of delivery.',
  },
  delivery_delayed: {
    sms: 'Hi {customer_name}, your RouteSphere delivery #{tracking_number} is running approximately {delay_minutes} minutes late. We apologise for the inconvenience.',
    whatsapp: 'Hi *{customer_name}* ⏳\n\nWe\'re sorry — your delivery *#{tracking_number}* is running approximately *{delay_minutes} minutes late*.\n\nWe apologise for the inconvenience and are doing our best to reach you as soon as possible.',
    push_title: 'Delivery running late',
    push_body: 'Order #{tracking_number} is delayed by ~{delay_minutes} min. We apologise for the inconvenience.',
  },
};

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (t, [k, v]) => t.replaceAll(`{${k}}`, v),
    template,
  );
}
