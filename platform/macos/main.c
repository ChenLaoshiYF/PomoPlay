// Small Cocoa + WebKit host. Use the public Objective-C runtime without
// importing any private headers. All ABI signatures are explicit for arm64.
typedef void *Obj;
typedef void *SEL;
typedef signed char Bool;
typedef struct {double x,y;} Point;
typedef struct {double width,height;} Size;
typedef struct {Point origin; Size size;} Rect;
extern Obj objc_getClass(const char *);
extern SEL sel_registerName(const char *);
extern void objc_msgSend(void);
extern Obj objc_autoreleasePoolPush(void);
extern void objc_autoreleasePoolPop(Obj);
extern Obj objc_allocateClassPair(Obj,const char*,unsigned long);
extern void objc_registerClassPair(Obj);
extern Bool class_addMethod(Obj,SEL,void*,const char*);
#define cls(n) objc_getClass(n)
#define sel(n) sel_registerName(n)
#define send(o,s) ((Obj(*)(Obj,SEL))(void*)objc_msgSend)((o),sel(s))
#define call(o,s,arg) ((Obj(*)(Obj,SEL,Obj))(void*)objc_msgSend)((o),sel(s),(arg))
#define put(o,s,arg) ((void(*)(Obj,SEL,Obj))(void*)objc_msgSend)((o),sel(s),(arg))
#define number(o,s,num) ((void(*)(Obj,SEL,long))(void*)objc_msgSend)((o),sel(s),(long)(num))
#define boolean(o,s,num) ((void(*)(Obj,SEL,Bool))(void*)objc_msgSend)((o),sel(s),(Bool)(num))
#define invoke(o,s) ((void(*)(Obj,SEL))(void*)objc_msgSend)((o),sel(s))
static Obj str(const char *s){return call(cls("NSString"),"stringWithUTF8String:",(Obj)s);}
typedef void (^FileResponse)(Obj urls);
static Obj openWebsite(Obj self,SEL cmd,Obj view,Obj config,Obj action,Obj features){
 Obj url=send(send(action,"request"),"URL");
 Obj text=send(url,"absoluteString");
 const char *addresses[]={"https://chenlaoshiyf.github.io/PomoPlay/","https://github.com/ChenLaoshiYF/PomoPlay/releases/latest"};
 const char *topics[]={"1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18"};
 for(int i=0;i<20;i++){
   Obj expected=i<2?str(addresses[i]):call(str("https://chenlaoshiyf.github.io/PomoPlay/guide/#"),"stringByAppendingString:",str(topics[i-2]));
   if(!((Bool(*)(Obj,SEL,Obj))(void*)objc_msgSend)(text,sel("isEqualToString:"),expected)) continue;
   ((Bool(*)(Obj,SEL,Obj))(void*)objc_msgSend)(send(cls("NSWorkspace"),"sharedWorkspace"),sel("openURL:"),url);
   break;
 }
 return 0;
}
static void openDocument(Obj self,SEL cmd,Obj web,Obj parameters,Obj frame,FileResponse reply){
 Obj panel=send(cls("NSOpenPanel"),"openPanel");
 boolean(panel,"setCanChooseFiles:",1);
 boolean(panel,"setCanChooseDirectories:",0);
 boolean(panel,"setAllowsMultipleSelection:",0);
 put(panel,"setMessage:",str("选择本机图片、日历（.ics）或番茄小憩备份（.json）"));
 Obj types[]={str("png"),str("jpg"),str("jpeg"),str("webp"),str("avif"),str("ics"),str("json")};
 Obj extensions=((Obj(*)(Obj,SEL,Obj*,unsigned long))(void*)objc_msgSend)(cls("NSArray"),sel("arrayWithObjects:count:"),types,7);
 put(panel,"setAllowedFileTypes:",extensions);
 long result=((long(*)(Obj,SEL))(void*)objc_msgSend)(panel,sel("runModal"));
 reply(result==1?send(panel,"URLs"):0);
}
static Bool isClass(Obj v,const char *name){
 return ((Bool(*)(Obj,SEL,Obj))(void*)objc_msgSend)(v,sel("isKindOfClass:"),cls(name));
}
static Bool same(Obj a,Obj b){
 return ((Bool(*)(Obj,SEL,Obj))(void*)objc_msgSend)(a,sel("isEqualToString:"),b);
}
static void saveDocument(Obj self,SEL cmd,Obj ctrl,Obj message){
 Obj frame=send(message,"frameInfo");
 if(!((Bool(*)(Obj,SEL))(void*)objc_msgSend)(frame,sel("isMainFrame")))return;
 Obj view=send(message,"webView"),bundle=send(cls("NSBundle"),"mainBundle");
 Obj url=((Obj(*)(Obj,SEL,Obj,Obj))(void*)objc_msgSend)(bundle,sel("URLForResource:withExtension:"),str("index"),str("html"));
 if(!same(send(send(view,"URL"),"path"),send(url,"path")))return;
 Obj body=send(message,"body");
 if(!isClass(body,"NSDictionary"))return;
 Obj filename=call(body,"objectForKey:",str("filename")),text=call(body,"objectForKey:",str("text"));
 if(!isClass(filename,"NSString")||!isClass(text,"NSString"))return;
 if(!same(filename,send(filename,"lastPathComponent")))return;
 Obj ext=send(filename,"pathExtension");
 Bool png=same(ext,str("png"));
 if(!png&&!same(ext,str("json"))&&!same(ext,str("csv"))&&!same(ext,str("ics")))return;
 if(((unsigned long(*)(Obj,SEL))(void*)objc_msgSend)(text,sel("length"))>12000000)return;
 Obj panel=send(cls("NSSavePanel"),"savePanel");
 put(panel,"setNameFieldStringValue:",filename);
 put(panel,"setAllowedFileTypes:",call(cls("NSArray"),"arrayWithObject:",ext));
 long result=((long(*)(Obj,SEL))(void*)objc_msgSend)(panel,sel("runModal"));
 Bool ok=0;
 if(result==1){
   Obj data=png?((Obj(*)(Obj,SEL,Obj,long))(void*)objc_msgSend)(send(cls("NSData"),"alloc"),sel("initWithBase64EncodedString:options:"),text,0)
               :((Obj(*)(Obj,SEL,long))(void*)objc_msgSend)(text,sel("dataUsingEncoding:"),4);
   if(data)ok=((Bool(*)(Obj,SEL,Obj,Bool))(void*)objc_msgSend)(data,sel("writeToURL:atomically:"),send(panel,"URL"),1);
   if(png&&data)invoke(data,"release");
 }
 ((void(*)(Obj,SEL,Obj,Obj))(void*)objc_msgSend)(view,sel("evaluateJavaScript:completionHandler:"),str(ok?"window.PomoSaved?.(true)":"window.PomoSaved?.(false)"),0);
}
static Bool onClose(Obj self,SEL cmd,Obj sender){return 1;}
static void menuItem(Obj m,const char *title,const char *action,const char *key){
 ((Obj(*)(Obj,SEL,Obj,SEL,Obj))(void*)objc_msgSend)(m,sel("addItemWithTitle:action:keyEquivalent:"),str(title),sel(action),str(key));
}
static Obj addMenu(Obj bar,const char *name){
 Obj item=send(cls("NSMenuItem"),"new");
 Obj m=call(send(cls("NSMenu"),"alloc"),"initWithTitle:",str(name));
 put(bar,"addItem:",item);put(item,"setSubmenu:",m);return m;
}
int main(void){
 Obj pool=objc_autoreleasePoolPush();
 Obj app=send(cls("NSApplication"),"sharedApplication");
 if(!app || !cls("WKWebView"))return 2;
 ((Bool(*)(Obj,SEL,long))(void*)objc_msgSend)(app,sel("setActivationPolicy:"),0);
 Obj kind=objc_allocateClassPair(cls("NSObject"),"PomoPlayDelegate",0);
 class_addMethod(kind,sel("applicationShouldTerminateAfterLastWindowClosed:"),(void*)onClose,"c@:@");
 class_addMethod(kind,sel("webView:runOpenPanelWithParameters:initiatedByFrame:completionHandler:"),(void*)openDocument,"v@:@@@@?");
 class_addMethod(kind,sel("webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:"),(void*)openWebsite,"@@:@@@@");
 class_addMethod(kind,sel("userContentController:didReceiveScriptMessage:"),(void*)saveDocument,"v@:@@");
 objc_registerClassPair(kind);
 Obj delegate=send(kind,"new");put(app,"setDelegate:",delegate);
 Obj bar=send(cls("NSMenu"),"new");
 Obj menu=addMenu(bar,"PomoPlay");
 menuItem(menu,"隐藏番茄小憩","hide:","h");menuItem(menu,"退出番茄小憩","terminate:","q");
 Obj edit=addMenu(bar,"编辑");
 menuItem(edit,"剪切","cut:","x");menuItem(edit,"复制","copy:","c");menuItem(edit,"粘贴","paste:","v");menuItem(edit,"全选","selectAll:","a");
 Obj win=addMenu(bar,"窗口");menuItem(win,"最小化","performMiniaturize:","m");menuItem(win,"关闭","performClose:","w");
 put(app,"setMainMenu:",bar);
 Rect frame={{0,0},{1120,716}};
 Obj window=((Obj(*)(Obj,SEL,Rect,unsigned long,unsigned long,Bool))(void*)objc_msgSend)(send(cls("NSWindow"),"alloc"),sel("initWithContentRect:styleMask:backing:defer:"),frame,15,2,0);
 put(window,"setTitle:",str("番茄小憩 · PomoPlay"));
 ((void(*)(Obj,SEL,Size))(void*)objc_msgSend)(window,sel("setContentMinSize:"),(Size){355,480});
 Obj config=send(cls("WKWebViewConfiguration"),"new");
 number(config,"setMediaTypesRequiringUserActionForPlayback:",0);
 ((void(*)(Obj,SEL,Obj,Obj))(void*)objc_msgSend)(send(config,"userContentController"),sel("addScriptMessageHandler:name:"),delegate,str("pomoSave"));
 Obj view=((Obj(*)(Obj,SEL,Rect,Obj))(void*)objc_msgSend)(send(cls("WKWebView"),"alloc"),sel("initWithFrame:configuration:"),frame,config);
 put(view,"setUIDelegate:",delegate);
 number(view,"setAutoresizingMask:",18);
 put(window,"setContentView:",view);
 Obj bundle=send(cls("NSBundle"),"mainBundle");
 Obj url=((Obj(*)(Obj,SEL,Obj,Obj))(void*)objc_msgSend)(bundle,sel("URLForResource:withExtension:"),str("index"),str("html"));
 if(!url||!view||!window)return 3;
 ((Obj(*)(Obj,SEL,Obj,Obj))(void*)objc_msgSend)(view,sel("loadFileURL:allowingReadAccessToURL:"),url,url);
 invoke(window,"center");put(window,"makeKeyAndOrderFront:",0);boolean(app,"activateIgnoringOtherApps:",1);
 invoke(app,"run");objc_autoreleasePoolPop(pool);return 0;
}
