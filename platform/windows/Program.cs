using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("番茄小憩 · PomoPlay")]
[assembly:AssemblyProduct("PomoPlay")]
[assembly:AssemblyFileVersion("0.6.0.0")]
[assembly:AssemblyVersion("0.6.0.0")]
class Program {
 static string app = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"PomoPlay");
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr value);
 static byte[] Bytes(string id) {
  using(Stream s=Assembly.GetExecutingAssembly().GetManifestResourceStream(id))
  using(MemoryStream b=new MemoryStream()){s.CopyTo(b);return b.ToArray();}
 }
 [STAThread] static void Main(string[] args) {
  try{SetProcessDpiAwarenessContext((IntPtr)(-4));}catch{}
  Directory.CreateDirectory(app);
  AppDomain.CurrentDomain.AssemblyResolve+=delegate(object sender, ResolveEventArgs ev){
   string n=new AssemblyName(ev.Name).Name;
   if(n=="Microsoft.Web.WebView2.Core"||n=="Microsoft.Web.WebView2.WinForms")return Assembly.Load(Bytes(n+".dll"));
   return null;
  };
  Application.EnableVisualStyles();
  Application.SetCompatibleTextRenderingDefault(false);
  Run(args);
 }
 [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
 static void Run(string[] args){
  bool test=args.Length>0 && args[0]=="--self-test";
  var folder=test?Path.Combine(app,"Test"):app;
  var assets=Path.Combine(folder,"content");var lib=Path.Combine(folder,"loader-1.0.2903.40");
  Directory.CreateDirectory(assets);Directory.CreateDirectory(lib);
  string dll=Path.Combine(lib,"WebView2Loader.dll");
  if(!File.Exists(dll))File.WriteAllBytes(dll,Bytes("WebView2Loader.dll"));
  CoreWebView2Environment.SetLoaderDllFolderPath(lib);
  File.WriteAllBytes(Path.Combine(assets,"index.html"),Bytes("index.html"));
  var f=new Form(){Text="番茄小憩 · PomoPlay",BackColor=Color.FromArgb(250,249,245),StartPosition=FormStartPosition.CenterScreen,MinimumSize=new Size(375,540),Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath)};
  var area=Screen.PrimaryScreen.WorkingArea;
  f.ClientSize=new Size(Math.Min(1380,(int)(area.Width*.85)),Math.Min(908,(int)(area.Height*.84)));
  if(test){f.ShowInTaskbar=false;f.Opacity=0;f.StartPosition=FormStartPosition.Manual;f.Location=new Point(-9000,-9000);}
  var browser=new WebView2(){Dock=DockStyle.Fill,DefaultBackgroundColor=f.BackColor};
  f.Controls.Add(browser);
  var oldBounds=f.Bounds;var oldState=f.WindowState;
  f.Load+=async delegate{
   try{
    var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,"profile"));
    await browser.EnsureCoreWebView2Async(env);
    var core=browser.CoreWebView2;
    core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.IsZoomControlEnabled=false;
    core.Settings.AreDevToolsEnabled=test;core.Settings.IsStatusBarEnabled=false;
    const string page="https://pomoplay.invalid/index.html";
    core.SetVirtualHostNameToFolderMapping("pomoplay.invalid",assets,CoreWebView2HostResourceAccessKind.Deny);
    core.NavigationStarting+=(sender,a)=>{if(a.Uri!=page && !(test&&a.Uri==page+"#lab"))a.Cancel=true;};
    core.NewWindowRequested+=(sender,a)=>{
     a.Handled=true;
     if(a.IsUserInitiated && (a.Uri=="https://chenlaoshiyf.github.io/PomoPlay/" || a.Uri=="https://github.com/ChenLaoshiYF/PomoPlay/releases/latest")){
      try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(a.Uri){UseShellExecute=true});}
      catch(System.ComponentModel.Win32Exception){MessageBox.Show("请复制网址到浏览器打开："+a.Uri);}
     }
    };
    core.ContainsFullScreenElementChanged+=(sender,a)=>{
     if(core.ContainsFullScreenElement){
      oldBounds=f.Bounds;oldState=f.WindowState;
      var screen=Screen.FromControl(f);f.WindowState=FormWindowState.Normal;f.FormBorderStyle=FormBorderStyle.None;f.Bounds=screen.Bounds;
     }else{f.FormBorderStyle=FormBorderStyle.Sizable;f.Bounds=oldBounds;f.WindowState=oldState;}
    };
    if(test)core.NavigationCompleted+=async (sender,a)=>{
     try{
      await Task.Delay(640);
      // Run in the separate test profile without audible output.
      await core.ExecuteScriptAsync(@"(()=>{const L=window.lab;if(!L)return; L.prefs.volume=.4;L.sound.wake();L.sound.master.gain.value=0;L.sound.prime(3);L.sound.prime(4);L.world.mix.select({rain:.3,white:.27},true)})()");
      for(int i=0;i<44;i++){
       await Task.Delay(180);
       if(await core.ExecuteScriptAsync("!!window.lab && lab.world.mix.active.size===2 && !!lab.sound.foley.cache[3] && !!lab.sound.foley.cache[4]")=="true")break;
      }
      var probe=await core.ExecuteScriptAsync(@"(()=>{const L=window.lab;if(!L)return 'missing';const t=L.timer;
      t.reset(0);t.toggle();L.open(L.toys[0]);L.bench.open('duck');L.stage.render(0.02);const ok={layers:L.world.mix.active.size,foley:!!L.sound.foley.cache[4],sky:L.world.land.current.id,clay:L.stage.toy.batch.n,shell:L.stage.toy.shell.cells.length,toys:L.toys.length,webgl:!!L.stage.renderer,clock:t.running,stage:L.stage.frames,width:L.stage.w,tag:document.getElementById('name').textContent};t.reset(0);L.world.mix.stop();return ok})()");
      File.WriteAllText(Path.Combine(folder,"self-test.json"),probe);
      using(var stream=File.Create(Path.Combine(folder,"self-test.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
      Environment.ExitCode=probe.Contains("webgl\":true")&&probe.Contains("layers\":2")&&probe.Contains("foley\":true")?0:2;
     }catch(Exception ex){File.WriteAllText(Path.Combine(folder,"failure.txt"),ex.ToString());Environment.ExitCode=3;}
     f.Close();
    };
    core.Navigate(page+(test?"#lab":""));
   }catch(Exception ex){
    Environment.ExitCode=1;
    if(test)File.WriteAllText(Path.Combine(folder,"failure.txt"),ex.ToString());
    else MessageBox.Show("无法载入内置页面，请检查 Microsoft Edge WebView2 Runtime。也可以直接打开离线 HTML。\n"+ex.Message,"番茄小憩");
    f.Close();
   }
  };
  Application.Run(f);
 }
}
