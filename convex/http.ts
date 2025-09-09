// convex/http.ts
import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';
import { Webhook } from 'svix';

const http = httpRouter();

const handleClerkWebhook = httpAction(async (ctx, request) => {
  try {
    const secret = process.env.CLERK_WEBHOOK_SECRET;
    if (!secret) {
      console.error('CLERK_WEBHOOK_SECRET missing');
      return new Response('Missing secret', { status: 500 });
    }

    const svixId = request.headers.get('svix-id');
    const svixTs = request.headers.get('svix-timestamp');
    const svixSig = request.headers.get('svix-signature');
    if (!svixId || !svixTs || !svixSig) {
      console.error('Missing svix headers');
      return new Response('Missing svix headers', { status: 400 });
    }

    const body = await request.text();
    const evt: any = new Webhook(secret).verify(body, {
      'svix-id': svixId,
      'svix-timestamp': svixTs,
      'svix-signature': svixSig,
    });

    console.log('Webhook OK:', evt.type);

    const { id } = evt.data;
    const type = evt.type;

    if (type === 'user.created') {
      const { email_addresses, first_name, last_name, username, image_url } =
        evt.data;
      const email = email_addresses[0]?.email_address;
      if (email) {
        await ctx.runMutation(internal.users.createUser, {
          clerkId: id,
          email,
          firstName: first_name || undefined,
          lastName: last_name || undefined,
          username: username || undefined,
          imageUrl: image_url || undefined,
        });
      }
    }

    if (type === 'user.updated') {
      const { email_addresses, first_name, last_name, username, image_url } =
        evt.data;
      const email = email_addresses[0]?.email_address;
      await ctx.runMutation(internal.users.updateUser, {
        clerkId: id,
        email,
        firstName: first_name || undefined,
        lastName: last_name || undefined,
        username: username || undefined,
        imageUrl: image_url || undefined,
      });
    }

    if (type === 'user.deleted') {
      await ctx.runMutation(internal.users.deleteUser, { clerkId: id });
    }

    return new Response('', { status: 200 });
  } catch (e) {
    console.error('Webhook error:', e);
    return new Response('Webhook handler failed', { status: 500 });
  }
});

http.route({
  path: '/clerk-webhook',
  method: 'POST',
  handler: handleClerkWebhook,
});

export default http;
