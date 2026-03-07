interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export async function sendEmail(apiKey: string, options: EmailOptions): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: options.from || 'EcomStore <noreply@yourdomain.com>',
        to: options.to,
        subject: options.subject,
        html: options.html,
      }),
    });

    if (!response.ok) {
      console.error('Email send failed:', await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error('Email send error:', error);
    return false;
  }
}

export function orderConfirmationEmail(order: {
  orderNumber: string;
  items: Array<{ name: string; quantity: number; price: number; total: number }>;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address1: string;
    address2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
}): string {
  const formatPrice = (amount: number) => `$${amount.toFixed(2)}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0ea5e9; margin: 0;">EcomStore</h1>
  </div>

  <div style="background: #f9fafb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
    <h2 style="margin-top: 0;">Thank you for your order!</h2>
    <p>Your order <strong>${order.orderNumber}</strong> has been confirmed.</p>
  </div>

  <h3>Order Details</h3>
  <table style="width: 100%; border-collapse: collapse;">
    <thead>
      <tr style="border-bottom: 2px solid #e5e7eb;">
        <th style="text-align: left; padding: 10px 0;">Item</th>
        <th style="text-align: center; padding: 10px 0;">Qty</th>
        <th style="text-align: right; padding: 10px 0;">Price</th>
      </tr>
    </thead>
    <tbody>
      ${order.items.map(item => `
        <tr style="border-bottom: 1px solid #e5e7eb;">
          <td style="padding: 10px 0;">${item.name}</td>
          <td style="text-align: center; padding: 10px 0;">${item.quantity}</td>
          <td style="text-align: right; padding: 10px 0;">${formatPrice(item.total)}</td>
        </tr>
      `).join('')}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align: right; padding: 10px 0;">Subtotal:</td>
        <td style="text-align: right; padding: 10px 0;">${formatPrice(order.subtotal)}</td>
      </tr>
      ${order.shipping > 0 ? `
        <tr>
          <td colspan="2" style="text-align: right; padding: 5px 0;">Shipping:</td>
          <td style="text-align: right; padding: 5px 0;">${formatPrice(order.shipping)}</td>
        </tr>
      ` : ''}
      ${order.tax > 0 ? `
        <tr>
          <td colspan="2" style="text-align: right; padding: 5px 0;">Tax:</td>
          <td style="text-align: right; padding: 5px 0;">${formatPrice(order.tax)}</td>
        </tr>
      ` : ''}
      <tr style="border-top: 2px solid #e5e7eb;">
        <td colspan="2" style="text-align: right; padding: 10px 0; font-weight: bold;">Total:</td>
        <td style="text-align: right; padding: 10px 0; font-weight: bold;">${formatPrice(order.total)}</td>
      </tr>
    </tfoot>
  </table>

  ${order.shippingAddress ? `
    <h3>Shipping Address</h3>
    <p style="margin: 0;">
      ${order.shippingAddress.firstName} ${order.shippingAddress.lastName}<br>
      ${order.shippingAddress.address1}<br>
      ${order.shippingAddress.address2 ? `${order.shippingAddress.address2}<br>` : ''}
      ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}<br>
      ${order.shippingAddress.country}
    </p>
  ` : ''}

  <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px;">
    <p>Questions? Contact us at support@yourdomain.com</p>
    <p>&copy; ${new Date().getFullYear()} EcomStore. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}

export function passwordResetEmail(resetUrl: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0ea5e9; margin: 0;">EcomStore</h1>
  </div>

  <h2>Reset Your Password</h2>
  <p>We received a request to reset your password. Click the button below to create a new password:</p>

  <div style="text-align: center; margin: 30px 0;">
    <a href="${resetUrl}" style="display: inline-block; background: #0ea5e9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
      Reset Password
    </a>
  </div>

  <p>If you didn't request a password reset, you can safely ignore this email. The link will expire in 1 hour.</p>

  <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px;">
    <p>&copy; ${new Date().getFullYear()} EcomStore. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}

export function shippingUpdateEmail(order: {
  orderNumber: string;
  customerName: string;
  trackingNumber: string;
  carrier?: string;
  estimatedDelivery?: string;
  trackingUrl?: string;
}): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Order Has Shipped</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f3f4f6;">
  <div style="background-color: #111827; padding: 32px; border-radius: 16px 16px 0 0; text-align: center;">
    <h1 style="color: white; margin: 0; font-size: 24px;">Your Order is On Its Way!</h1>
  </div>

  <div style="background-color: white; padding: 32px; border-radius: 0 0 16px 16px;">
    <p style="color: #374151; margin: 0 0 24px;">Hi ${order.customerName},</p>
    <p style="color: #6b7280; margin: 0 0 24px;">
      Great news! Your order <strong>${order.orderNumber}</strong> has been shipped and is on its way to you.
    </p>

    <div style="background-color: #f9fafb; padding: 20px; border-radius: 12px; margin-bottom: 24px;">
      ${order.carrier ? `
      <div style="margin-bottom: 12px;">
        <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase;">Carrier</p>
        <p style="color: #111827; margin: 0; font-weight: 600;">${order.carrier}</p>
      </div>
      ` : ''}
      <div style="margin-bottom: 12px;">
        <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase;">Tracking Number</p>
        <p style="color: #111827; margin: 0; font-weight: 600; font-family: monospace;">${order.trackingNumber}</p>
      </div>
      ${order.estimatedDelivery ? `
      <div>
        <p style="color: #6b7280; margin: 0 0 4px; font-size: 12px; text-transform: uppercase;">Estimated Delivery</p>
        <p style="color: #111827; margin: 0; font-weight: 600;">${order.estimatedDelivery}</p>
      </div>
      ` : ''}
    </div>

    <div style="text-align: center;">
      <a href="${order.trackingUrl || '#'}" style="display: inline-block; background-color: #111827; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600;">
        Track Your Package
      </a>
    </div>
  </div>

  <p style="text-align: center; color: #9ca3af; font-size: 12px; margin-top: 24px;">
    &copy; ${new Date().getFullYear()} EcomStore. All rights reserved.
  </p>
</body>
</html>
  `;
}

export function welcomeEmail(name: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to EcomStore</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; margin-bottom: 30px;">
    <h1 style="color: #0ea5e9; margin: 0;">EcomStore</h1>
  </div>

  <h2>Welcome, ${name}!</h2>
  <p>Thank you for creating an account with EcomStore. We're excited to have you!</p>

  <p>Here's what you can do now:</p>
  <ul>
    <li>Browse our collection of amazing products</li>
    <li>Add items to your wishlist</li>
    <li>Enjoy exclusive member discounts</li>
    <li>Track your orders easily</li>
  </ul>

  <div style="text-align: center; margin: 30px 0;">
    <a href="${process.env.SITE_URL || 'http://localhost:4321'}/products" style="display: inline-block; background: #0ea5e9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
      Start Shopping
    </a>
  </div>

  <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px;">
    <p>&copy; ${new Date().getFullYear()} EcomStore. All rights reserved.</p>
  </div>
</body>
</html>
  `;
}
