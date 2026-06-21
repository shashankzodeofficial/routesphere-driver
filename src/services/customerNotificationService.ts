import { Linking, Alert } from 'react-native';
import { NOTIFICATION_TEMPLATES, fillTemplate } from '../constants/notificationTemplates';
import type { Order, CustomerNotificationType } from '../types';

export async function callCustomer(phone: string): Promise<void> {
  const url = `tel:${phone}`;
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  } else {
    Alert.alert('Cannot Call', 'Phone call is not supported on this device.');
  }
}

export async function whatsappCustomer(phone: string, message: string): Promise<void> {
  const normalized = phone.startsWith('+') ? phone.replace('+', '') : `91${phone.replace(/^0/, '')}`;
  const encoded = encodeURIComponent(message);
  const url = `whatsapp://send?phone=${normalized}&text=${encoded}`;
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  } else {
    Alert.alert('WhatsApp Not Installed', 'WhatsApp is not installed on this device.');
  }
}

interface SendNotificationParams {
  order: Order;
  notificationType: CustomerNotificationType;
  driverName: string;
  delayMinutes?: number;
}

export async function sendCustomerNotification({ order, notificationType, driverName, delayMinutes = 0 }: SendNotificationParams): Promise<void> {
  // Preview: simulate API call with delay
  await new Promise(r => setTimeout(r, 600));
  const template = NOTIFICATION_TEMPLATES[notificationType];
  const vars = {
    customer_name: order.customer.name.split(' ')[0],
    tracking_number: order.tracking_number,
    driver_name: driverName,
    address: `${order.customer.address_line1}, ${order.customer.city}`,
    item_count: String(order.packages.length),
    delay_minutes: String(delayMinutes),
  };
  console.log('[Preview] Notification sent:', notificationType, fillTemplate(template.sms, vars));
}

export async function sendRiderStartedNotification(order: Order, driverName: string) {
  return sendCustomerNotification({ order, notificationType: 'rider_started', driverName });
}
export async function sendRiderArrivingNotification(order: Order, driverName: string) {
  return sendCustomerNotification({ order, notificationType: 'rider_arriving', driverName });
}
export async function sendDeliveryCompletedNotification(order: Order, driverName: string) {
  return sendCustomerNotification({ order, notificationType: 'delivery_completed', driverName });
}
export async function sendDeliveryDelayedNotification(order: Order, driverName: string, delayMinutes: number) {
  return sendCustomerNotification({ order, notificationType: 'delivery_delayed', driverName, delayMinutes });
}
