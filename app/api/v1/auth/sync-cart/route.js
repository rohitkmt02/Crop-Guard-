import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { cookies } from 'next/headers';

export async function POST(req) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('cart_session_token')?.value;

    if (!user || !sessionToken) {
        return NextResponse.json({ message: 'Nothing to sync' });
    }

    // 1. Get Guest Cart
    const { data: guestCart } = await supabase
        .from('carts')
        .select('cart_id')
        .eq('session_token', sessionToken)
        .single();

    if (!guestCart) {
        return NextResponse.json({ message: 'No guest cart found' });
    }

    // 2. Get or Create User Cart
    let userCartId;
    const { data: userCart } = await supabase
        .from('carts')
        .select('cart_id')
        .eq('user_id', user.id)
        .single();

    if (userCart) {
        userCartId = userCart.cart_id;
    } else {
        const { data: newCart } = await supabase
            .from('carts')
            .insert({ user_id: user.id })
            .select('cart_id')
            .single();
        userCartId = newCart.cart_id;
    }

    // 3. Get Guest Items
    const { data: guestItems } = await supabase
        .from('cart_items')
        .select('*')
        .eq('cart_id', guestCart.cart_id);

    if (guestItems && guestItems.length > 0) {
        for (const item of guestItems) {
            // Check if item exists in user cart
            const { data: existingItem } = await supabase
                .from('cart_items')
                .select('item_id, quantity')
                .eq('cart_id', userCartId)
                .eq('product_id', item.product_id)
                .single();

            if (existingItem) {
                // Update quantity
                await supabase
                    .from('cart_items')
                    .update({ quantity: existingItem.quantity + item.quantity })
                    .eq('item_id', existingItem.item_id);
            } else {
                // Insert new item
                await supabase
                    .from('cart_items')
                    .insert({
                        cart_id: userCartId,
                        product_id: item.product_id,
                        quantity: item.quantity
                    });
            }
        }
    }

    // 4. Delete Guest Cart (Cascade deletes items)
    await supabase
        .from('carts')
        .delete()
        .eq('cart_id', guestCart.cart_id);

    // 5. Clear Cookie
    cookieStore.delete('cart_session_token');

    return NextResponse.json({ success: true });
}
