'use client';

import { useEffect, useState } from 'react';
import { ShoppingCart, Trash2, ExternalLink, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { generateAmazonLink } from '@/lib/external-link-generator';
import { useTranslation } from '@/lib/translations';

export default function ShoppingListPage() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(null);
    const t = useTranslation();

    const fetchList = async () => {
        try {
            const res = await fetch('/api/v1/cart');
            const data = await res.json();
            setItems(data.items || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchList();
    }, []);

    const removeItem = async (itemId) => {
        setUpdating(itemId);
        try {
            await fetch(`/api/v1/cart?itemId=${itemId}`, {
                method: 'DELETE',
            });
            await fetchList();
        } finally {
            setUpdating(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="w-10 h-10 border-4 border-electric-aqua border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <main className="min-h-[calc(100vh-64px)] bg-gray-50 py-8 px-4 sm:px-6 lg:px-8 fade-in-up">
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-deep-forest flex items-center justify-center text-electric-aqua shadow-lg">
                        <ShoppingCart className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{t('shoppingListTitle')}</h1>
                        <p className="text-sm text-gray-500">{t('shoppingListDesc')}</p>
                    </div>
                </div>

                {items.length === 0 ? (
                    <Card className="text-center py-12">
                        <CardContent>
                            <p className="text-gray-500 mb-6">{t('emptyList')}</p>
                            <Button asChild className="bg-deep-forest">
                                <a href="/upload">{t('startNewDiagnosis')}</a>
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="space-y-4">
                        {items.map((item) => (
                            <Card key={item.item_id} className="overflow-hidden">
                                <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-gray-900">{item.product.name}</h3>
                                        <p className="text-sm text-gray-500 font-medium">{item.product.technical_formula}</p>
                                        <div className="flex items-center gap-2 mt-2">
                                            <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded">
                                                {item.product.category || t('treatment')}
                                            </span>
                                            <span className="text-xs text-green-700 font-bold">
                                                {t('dosage')}: {item.product.dosage_metric || t('seeLabel')}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 w-full sm:w-auto">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            onClick={() => removeItem(item.item_id)}
                                            disabled={updating === item.item_id}
                                            className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-100"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            asChild
                                            className="flex-1 sm:flex-none bg-deep-forest hover:bg-deep-forest/90 shadow-md"
                                        >
                                            <a
                                                href={generateAmazonLink(item.product.name)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2"
                                            >
                                                {t('buyOnline')} <ExternalLink className="w-4 h-4" />
                                            </a>
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}

                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                            <div className="p-2 bg-white rounded-full shadow-sm">
                                <ArrowRight className="w-4 h-4 text-blue-600" />
                            </div>
                            <div>
                                <h4 className="font-bold text-blue-900 text-sm">{t('externalPurchase')}</h4>
                                <p className="text-xs text-blue-700 mt-1">
                                    {t('externalPurchaseDesc')}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
