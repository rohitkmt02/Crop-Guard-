import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

// Helper to get cart_id
async function getCartId(supabase, user) {
    const cookieStore = await cookies();
    let cartId = null;

    if (user) {
        // Logged in user
        const { data: cart } = await supabase
            .from('carts')
            .select('cart_id')
            .eq('user_id', user.id)
            .single();

        if (cart) {
            cartId = cart.cart_id;
        } else {
            // Create cart for user
            const { data: newCart, error } = await supabase
                .from('carts')
                .insert({ user_id: user.id })
                .select('cart_id')
                .single();
            if (newCart) cartId = newCart.cart_id;
        }
    } else {
        // Guest user
        const sessionToken = cookieStore.get('cart_session_token')?.value;

        if (sessionToken) {
            const { data: cart } = await supabase
                .from('carts')
                .select('cart_id')
                .eq('session_token', sessionToken)
                .single();
            if (cart) cartId = cart.cart_id;
        }

        if (!cartId) {
            // Create new guest cart
            const newSessionToken = crypto.randomUUID();
            const { data: newCart } = await supabase
                .from('carts')
                .insert({ session_token: newSessionToken })
                .select('cart_id')
                .single();

            if (newCart) {
                cartId = newCart.cart_id;
                // Set cookie
                cookieStore.set('cart_session_token', newSessionToken, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    maxAge: 60 * 60 * 24 * 30 // 30 days
                });
            }
        }
    }
    return cartId;
}

export async function GET(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const cartId = await getCartId(supabase, user);
    if (!cartId) return NextResponse.json({ items: [] });

    const { data: items, error } = await supabase
        .from('cart_items')
        .select(`
      *,
      product:products (
        name,
        price_inr,
        image_url,
        technical_formula
      )
    `)
        .eq('cart_id', cartId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ items });
}

export async function POST(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { productId, quantity } = await req.json();

    if (!productId) return NextResponse.json({ error: 'Product ID required' }, { status: 400 });

    const cartId = await getCartId(supabase, user);
    if (!cartId) return NextResponse.json({ error: 'Failed to get cart' }, { status: 500 });

    // Check if item exists
    const { data: existingItem } = await supabase
        .from('cart_items')
        .select('item_id, quantity')
        .eq('cart_id', cartId)
        .eq('product_id', productId)
        .single();

    let error;
    if (existingItem) {
        const { error: updateError } = await supabase
            .from('cart_items')
            .update({ quantity: existingItem.quantity + (quantity || 1) })
            .eq('item_id', existingItem.item_id);
        error = updateError;
    } else {
        const { error: insertError } = await supabase
            .from('cart_items')
            .insert({
                cart_id: cartId,
                product_id: productId,
                quantity: quantity || 1
            });
        error = insertError;
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}

export async function PUT(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { itemId, quantity } = await req.json();

    const cartId = await getCartId(supabase, user);
    if (!cartId) return NextResponse.json({ error: 'Failed to get cart' }, { status: 500 });

    const { error } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('item_id', itemId)
        .eq('cart_id', cartId); // Security check

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}

export async function DELETE(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get('itemId');

    const cartId = await getCartId(supabase, user);
    if (!cartId) return NextResponse.json({ error: 'Failed to get cart' }, { status: 500 });

    const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('item_id', itemId)
        .eq('cart_id', cartId); // Security check

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
}
