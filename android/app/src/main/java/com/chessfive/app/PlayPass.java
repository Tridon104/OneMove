package com.chessfive.app;

import android.content.Intent;
import android.net.Uri;
import androidx.webkit.JavaScriptReplyProxy;
import com.android.billingclient.api.*;
import java.util.Collections;
import java.util.List;

// Adult local assets only. Only the server may grant or acknowledge an entitlement.
final class PlayPass implements PurchasesUpdatedListener {
    private static final String PRODUCT="chessfive_premium";
    private final Launcher activity;
    private BillingClient client;
    private JavaScriptReplyProxy channel;
    private String player;
    private ProductDetails product;
    private String offer;
    private int generation;
    private boolean restoring;
    private void restore(){
        if(restoring||client==null)return;
        restoring=true;
        final int request=++generation;
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
            (result,list)->activity.runOnUiThread(()->{
                restoring=false;
                if(request!=generation||client==null)return;
                // Do not loop if Play also fails the ownership lookup.
                if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){send("error");return;}
                onPurchasesUpdated(result,list);
            }));
    }

    PlayPass(Launcher activity){ this.activity=activity; }
    private void send(String value){
        activity.runOnUiThread(()->{
            if(channel!=null && !activity.isDestroyed()) channel.postMessage(value);
        });
    }
    private void query(){
        product=null;
        offer=null;
        final int request=++generation;
        QueryProductDetailsParams.Product item=QueryProductDetailsParams.Product.newBuilder()
            .setProductId(PRODUCT).setProductType(BillingClient.ProductType.SUBS).build();
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(item)).build(),(result,details)->activity.runOnUiThread(()->{
            if(request!=generation||client==null)return;
            if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK){send("unavailable");return;}
            for(ProductDetails p:details.getProductDetailsList()){
                if(!PRODUCT.equals(p.getProductId())||p.getSubscriptionOfferDetails()==null)continue;
                for(ProductDetails.SubscriptionOfferDetails o:p.getSubscriptionOfferDetails()){
                    if(!"monthly".equals(o.getBasePlanId())||o.getOfferId()!=null)continue;
                    List<ProductDetails.PricingPhase> phases=o.getPricingPhases().getPricingPhaseList();
                    if(phases.size()!=1||!"P1M".equals(phases.get(0).getBillingPeriod())||
                        phases.get(0).getRecurrenceMode()!=ProductDetails.RecurrenceMode.INFINITE_RECURRING)continue;
                    product=p;
                    offer=o.getOfferToken();
                    send("price:"+phases.get(0).getFormattedPrice());
                    return;
                }
            }
            send("unavailable");
        }));
    }
    void request(String command,JavaScriptReplyProxy reply){
        channel=reply;
        if(command.equals("manage")){
            try{
                activity.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(
                    "https://play.google.com/store/account/subscriptions?sku="+PRODUCT+"&package="+activity.getPackageName())));
            }catch(android.content.ActivityNotFoundException e){send("error");}
            return;
        }
        if(!command.matches("(price|buy|restore):[a-f0-9]{64}"))return;
        player=command.substring(command.indexOf(':')+1);
        if(client==null)client=BillingClient.newBuilder(activity).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
        if(client.isReady()){run(command);return;}
        client.startConnection(new BillingClientStateListener(){
            public void onBillingSetupFinished(BillingResult result){
                if(client!=null&&result.getResponseCode()==BillingClient.BillingResponseCode.OK)run(command);
                else send("error");
            }
            public void onBillingServiceDisconnected(){send("error");}
        });
    }
    private void run(String command){
        if(command.startsWith("price:")){query();return;}
        if(command.startsWith("restore:")){
            restore();
            return;
        }
        if(product==null||offer==null){send("unavailable");return;}
        BillingFlowParams.ProductDetailsParams item=BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(product).setOfferToken(offer).build();
        BillingResult result=client.launchBillingFlow(activity,BillingFlowParams.newBuilder()
            .setObfuscatedAccountId(player).setProductDetailsParamsList(Collections.singletonList(item)).build());
        if(result.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)restore();
        else if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK)send("error");
    }
    @Override public void onPurchasesUpdated(BillingResult result,List<Purchase> list){
        if(client==null||player==null)return;
        if(result.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED){restore();return;}
        if(result.getResponseCode()==BillingClient.BillingResponseCode.USER_CANCELED){send("cancel");return;}
        if(result.getResponseCode()!=BillingClient.BillingResponseCode.OK||list==null){send("error");return;}
        for(Purchase p:list){
            if(!p.getProducts().contains(PRODUCT))continue;
            if(p.getAccountIdentifiers()==null||!player.equals(p.getAccountIdentifiers().getObfuscatedAccountId()))continue;
            if(p.getPurchaseState()==Purchase.PurchaseState.PURCHASED)send("receipt:"+p.getPurchaseToken());
            else send("pending");
            return;
        }
        send("empty");
    }
    void close(){
        channel=null;
        if(client!=null)client.endConnection();
        client=null;
    }
}
