import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export async function POST(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const cookieStore = await cookies();

    // Get cart_id (logic similar to cart route, but simplified here as we expect a checkout context)
    // For checkout, we prioritize User, but allow Guest checkout if we support it.
    // The prompt says "Secure Checkout... strictly server-only, secured via RLS/Auth".
    // Usually checkout requires user details.

    let cartId = null;
    let userIdToUse = user?.id || null;

    if (user) {
        const { data: cart } = await supabase.from('carts').select('cart_id').eq('user_id', user.id).single();
        cartId = cart?.cart_id;
    } else {
        const sessionToken = cookieStore.get('cart_session_token')?.value;
        if (sessionToken) {
            const { data: cart } = await supabase.from('carts').select('cart_id').eq('session_token', sessionToken).single();
            cartId = cart?.cart_id;
        }
    }

    if (!cartId) return NextResponse.json({ error: 'Cart not found' }, { status: 400 });

    const { addressId, paymentMethod } = await req.json();

    // 1. Fetch Cart Items with Prices
    const { data: items } = await supabase
        .from('cart_items')
        .select(`
      product_id,
      quantity,
      product:products (
        price_inr,
        stock_level
      )
    `)
        .eq('cart_id', cartId);

    if (!items || items.length === 0) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });

    // 2. Calculate Total & Verify Stock
    let totalAmount = 0;
    const orderItemsData = [];

    for (const item of items) {
        if (item.product.stock_level < item.quantity) {
            return NextResponse.json({ error: `Insufficient stock for product ID ${item.product_id}` }, { status: 400 });
        }
        const price = item.product.price_inr;
        totalAmount += price * item.quantity;
        orderItemsData.push({
            product_id: item.product_id,
            quantity: item.quantity,
            price_at_purchase: price
        });
    }

    // 3. Create Order
    const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
            user_id: userIdToUse,
            total_amount: totalAmount,
            status: 'paid', // Mocking successful payment
            payment_ref: `MOCK_${Date.now()}`,
            shipping_address_id: addressId
        })
        .select('order_id')
        .single();

    if (orderError) return NextResponse.json({ error: orderError.message }, { status: 500 });

    // 4. Create Order Items
    const orderItemsToInsert = orderItemsData.map(item => ({
        order_id: order.order_id,
        ...item
    }));

    const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

    if (itemsError) return NextResponse.json({ error: itemsError.message }, { status: 500 });

    // 5. Update Stock (Optional but good)
    // Doing this in a loop for simplicity, ideally use a stored procedure or single query if possible
    for (const item of items) {
        await supabase
            .from('products')
            .update({ stock_level: item.product.stock_level - item.quantity })
            .eq('product_id', item.product_id);
    }

    // 6. Clear Cart
    await supabase.from('cart_items').delete().eq('cart_id', cartId);
    // Optionally delete the cart itself or just empty it. Usually we just empty it.

    return NextResponse.json({ success: true, orderId: order.order_id });
}
