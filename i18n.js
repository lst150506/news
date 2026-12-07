/* 时政汇总帖子本：四语言界面（简体 / 繁体 / English / Français）
   只翻译界面文案，不碰用户发布的内容。 */
(function(){
  const LKEY='shizheng.lang.v1';
  const PACKS={
    'zh-CN':{},
    'zh-TW':{
      '时政汇总':'時政彙總','● 纯本地 · 无服务器':'● 本機 · 無伺服器','界面语言':'介面語言',
      '我的主页':'我的主頁','消息':'訊息','免打扰设置':'免打擾設定','免打扰':'免打擾','免打扰中':'免打擾中',
      '账号设置':'帳號設定','草稿箱':'草稿箱','我的待审核':'我的待稽核','帖子审核':'帖子稽核',
      '黑名单管理':'黑名單管理','黑名单':'黑名單','举报处理':'檢舉處理','导出我的数据':'匯出我的資料',
      '导入数据':'匯入資料','退出登录':'登出','退出':'登出','返回帖子本':'返回帖子本','查看原帖':'查看原帖 →',
      '累计帖子':'累計帖子','今日发布':'今日發布','我发布的':'我發布的','涉及分类':'涉及分類',
      '累计浏览':'累計瀏覽','今日浏览':'今日瀏覽','全部':'全部','关注':'關注','⭐ 特别':'⭐ 特別',
      '收藏':'收藏','搜标题 / 正文 / 作者':'搜標題 / 內文 / 作者','滚动播报':'滾動播報','分类分布':'分類分布',
      '发布排行':'發布排行','浏览排行':'瀏覽排行','我的关注':'我的關注','我的收藏':'我的收藏','数据工具':'資料工具',
      '载入示例':'載入範例','导出备份':'匯出備份','导入备份':'匯入備份','清空我的':'清空我的',
      '清空全部（含其他账号）':'清空全部（含其他帳號）','发布新帖子':'發布新帖子','编辑帖子':'編輯帖子',
      '继续编辑草稿':'繼續編輯草稿','标题（留空自动取正文第一行）':'標題（留空自動取內文第一行）',
      '写点什么… 支持回车分段':'寫點什麼… 支援換行分段','直接 Ctrl+V 粘贴截图就能配图':'直接 Ctrl+V 貼上螢幕截圖即可配圖',
      '关闭评论区':'關閉評論區','精选评论区':'精選評論區','合集（可留空，输入名字新建/选择）':'合集（可留空，輸入名稱新增/選擇）',
      '点击添加附件（任意格式，可多选）':'點擊新增附件（任意格式，可多選）','点击添加视频':'點擊新增影片',
      '存草稿':'存草稿','取消':'取消','发布':'發布','保存修改':'儲存修改','提及':'提及','链接':'連結',
      '字号':'字級','颜色':'顏色','添加表情':'新增表情','点击选择表情':'點擊選擇表情','上传自定义表情':'上傳自訂表情',
      '评论':'評論','还没有评论，来当第一个吧':'還沒有評論，來當第一個吧','友善地说点什么… Ctrl+Enter 发表':'友善地說點什麼… Ctrl+Enter 發表',
      '发送':'傳送','关闭':'關閉','复制全文':'複製全文','点赞':'按讚','已赞':'已讚','已收藏':'已收藏',
      '引用':'引用','转贴':'轉貼','私信':'私訊','拉黑':'封鎖','解除拉黑':'解除封鎖','举报':'檢舉',
      '编辑':'編輯','删除':'刪除','置顶':'置頂','取消置顶':'取消置頂','开启评论区':'開啟評論區',
      '仅作者可编辑':'僅作者可編輯','已关注':'已關注','我':'我','我发布的':'我發布的',
      '关注动态':'關注動態','从头看最新帖子':'看最新帖子','还没有关注的动态':'還沒有關注的動態',
      '去关注一些人':'去關注一些人','每 3 秒自动刷新':'每 3 秒自動重新整理','最新动态':'最新動態',
      '登录':'登入','注册':'註冊','忘记密码':'忘記密碼','账号':'帳號','密码':'密碼','注册并登录':'註冊並登入',
      '返回登录':'返回登入','安全问题（忘记密码时要用）':'安全問題（忘記密碼時要用）','答案':'答案',
      '还没有帖子，点右下角 ＋ 发第一条':'還沒有帖子，點右下角 ＋ 發第一條','分类下还没有帖子':'分類下還沒有帖子',
      '没有更多了':'沒有更多了','正在加载…':'正在載入…','没有可显示的帖子':'沒有可顯示的帖子',
      '从左侧选择一个联系人开始聊天':'從左側選擇一個聯絡人開始聊天','看主页':'看主頁','输入消息… Ctrl+Enter 发送':'輸入訊息… Ctrl+Enter 傳送',
      '引用帖子':'引用帖子','附件':'附件','全部已读':'全部已讀','还没有动态':'還沒有動態',
      '从这里开始':'從這裡開始','回到顶部':'回到頂部','公开':'公開','私密':'私密','仅指定的人可见':'僅指定的人可見',
      '可见范围':'可見範圍','选择可见用户':'選擇可見使用者','发起投票':'發起投票','发起评分':'發起評分',
      '修改投票':'修改投票','删除投票':'刪除投票','修改评分':'修改評分','删除评分':'刪除評分',
      '投票问题':'投票問題','选项':'選項','添加选项':'新增選項','结束时间（可留空）':'結束時間（可留空）',
      '保存投票':'儲存投票','投票已结束':'投票已結束','你已经投过票了':'你已經投過票了','投票':'投票',
      '人参与':'人參與','评分':'評分','人评分':'人評分','平均':'平均','分':'分','给这条帖子打分':'給這條帖子打分',
      '提交评分':'提交評分','自定义表情':'自訂表情','表情':'表情'
    },
    'en':{
      '时政汇总':'Current Affairs Digest','● 纯本地 · 无服务器':'● Local-first · No server needed','界面语言':'Language',
      '我的主页':'My profile','消息':'Messages','免打扰设置':'Quiet hours','免打扰':'Quiet','免打扰中':'Quiet on',
      '账号设置':'Account settings','草稿箱':'Drafts','我的待审核':'My pending reviews','帖子审核':'Post reviews',
      '黑名单管理':'Blocked users','黑名单':'Blocked','举报处理':'Reports','导出我的数据':'Export my data',
      '导入数据':'Import data','退出登录':'Log out','退出':'Log out','返回帖子本':'Back to posts','查看原帖':'Open post →',
      '累计帖子':'Total posts','今日发布':'Posted today','我发布的':'My posts','涉及分类':'Categories',
      '累计浏览':'Total views','今日浏览':'Views today','全部':'All','关注':'Following','⭐ 特别':'⭐ Favorites',
      '收藏':'Saved','搜标题 / 正文 / 作者':'Search title / text / author','滚动播报':'Live ticker',
      '分类分布':'By category','发布排行':'Top authors','浏览排行':'Most viewed','我的关注':'Following',
      '我的收藏':'Saved posts','数据工具':'Data tools','载入示例':'Load samples','导出备份':'Export backup',
      '导入备份':'Import backup','清空我的':'Clear my data','清空全部（含其他账号）':'Clear all data',
      '发布新帖子':'New post','编辑帖子':'Edit post','继续编辑草稿':'Continue draft',
      '标题（留空自动取正文第一行）':'Title (leave blank to use first line)',
      '写点什么… 支持回车分段':'Write something… line breaks supported',
      '直接 Ctrl+V 粘贴截图就能配图':'Paste screenshots with Ctrl+V',
      '关闭评论区':'Disable comments','精选评论区':'Featured comments',
      '合集（可留空，输入名字新建/选择）':'Collection (optional)','点击添加附件（任意格式，可多选）':'Click to add files (any format, multiple)',
      '点击添加视频':'Click to add video','存草稿':'Save draft','取消':'Cancel','发布':'Publish',
      '保存修改':'Save changes','提及':'Mention','链接':'Link','字号':'Text size','颜色':'Color',
      '添加表情':'Add emoji','点击选择表情':'Pick an emoji','上传自定义表情':'Upload custom emoji',
      '评论':'Comments','还没有评论，来当第一个吧':'No comments yet. Be the first.',
      '友善地说点什么… Ctrl+Enter 发表':'Write a kind comment… Ctrl+Enter to send','发送':'Send','关闭':'Close',
      '复制全文':'Copy post','点赞':'Like','已赞':'Liked','已收藏':'Saved','引用':'Quote','转贴':'Repost',
      '私信':'Message','拉黑':'Block','解除拉黑':'Unblock','举报':'Report','编辑':'Edit','删除':'Delete',
      '置顶':'Pin','取消置顶':'Unpin','开启评论区':'Enable comments','仅作者可编辑':'Author only',
      '已关注':'Following','我':'Me','关注动态':'Following feed','从头看最新帖子':'Latest from people you follow',
      '还没有关注的动态':'Nothing from your follows yet','去关注一些人':'Follow someone first',
      '每 3 秒自动刷新':'Auto-refreshes every 3s','最新动态':'Latest activity','登录':'Log in','注册':'Sign up',
      '忘记密码':'Forgot password','账号':'Username','密码':'Password','注册并登录':'Sign up & log in',
      '返回登录':'Back to login','安全问题（忘记密码时要用）':'Security question','答案':'Answer',
      '还没有帖子，点右下角 ＋ 发第一条':'No posts yet. Tap + to write one.','分类下还没有帖子':'No posts in this category',
      '没有更多了':'No more posts','正在加载…':'Loading…','没有可显示的帖子':'No posts to show',
      '从左侧选择一个联系人开始聊天':'Pick a conversation on the left','看主页':'View profile',
      '输入消息… Ctrl+Enter 发送':'Type a message… Ctrl+Enter to send','引用帖子':'Quote post','附件':'File',
      '全部已读':'Mark all read','还没有动态':'No activity yet','从这里开始':'Start here','回到顶部':'Back to top',
      '公开':'Public','私密':'Private','仅指定的人可见':'Only selected people','可见范围':'Visibility',
      '选择可见用户':'Choose viewers','发起投票':'Start poll','发起评分':'Start rating','修改投票':'Edit poll',
      '删除投票':'Delete poll','修改评分':'Edit rating','删除评分':'Delete rating','投票问题':'Poll question',
      '选项':'Option','添加选项':'Add option','结束时间（可留空）':'End time (optional)','保存投票':'Save poll',
      '投票已结束':'Poll has ended','你已经投过票了':'You already voted','投票':'Poll','人参与':'votes',
      '评分':'Rating','人评分':'ratings','平均':'Average','分':'stars','给这条帖子打分':'Rate this post',
      '提交评分':'Submit rating','自定义表情':'Custom emoji','表情':'Emoji'
    },
    'fr':{
      '时政汇总':'Actualités','● 纯本地 · 无服务器':'● Local · Sans serveur','界面语言':'Langue',
      '我的主页':'Mon profil','消息':'Messages','免打扰设置':'Mode silencieux','免打扰':'Silencieux',
      '免打扰中':'Silence activé','账号设置':'Paramètres du compte','草稿箱':'Brouillons',
      '我的待审核':'Mes publications en attente','帖子审核':'Modération','黑名单管理':'Utilisateurs bloqués',
      '黑名单':'Bloqués','举报处理':'Signalements','导出我的数据':'Exporter mes données',
      '导入数据':'Importer des données','退出登录':'Se déconnecter','退出':'Déconnexion','返回帖子本':'Retour aux publications','查看原帖':'Ouvrir →',
      '累计帖子':'Publications','今日发布':'Publiés aujourd’hui','我发布的':'Mes publications','涉及分类':'Catégories',
      '累计浏览':'Vues totales','今日浏览':'Vues du jour','全部':'Tout','关注':'Abonnements','⭐ 特别':'⭐ Favoris',
      '收藏':'Enregistrés','搜标题 / 正文 / 作者':'Rechercher titre / texte / auteur','滚动播报':'Fil d’actualité',
      '分类分布':'Par catégorie','发布排行':'Top auteurs','浏览排行':'Plus vus','我的关注':'Mes abonnements',
      '我的收藏':'Mes favoris','数据工具':'Outils de données','载入示例':'Charger exemples','导出备份':'Exporter',
      '导入备份':'Importer','清空我的':'Effacer mes données','清空全部（含其他账号）':'Tout effacer',
      '发布新帖子':'Nouvelle publication','编辑帖子':'Modifier','继续编辑草稿':'Reprendre le brouillon',
      '标题（留空自动取正文第一行）':'Titre (facultatif)','写点什么… 支持回车分段':'Écrivez quelque chose…',
      '直接 Ctrl+V 粘贴截图就能配图':'Collez une capture avec Ctrl+V','关闭评论区':'Désactiver les commentaires',
      '精选评论区':'Commentaires mis en avant','合集（可留空，输入名字新建/选择）':'Collection (facultatif)',
      '点击添加附件（任意格式，可多选）':'Ajouter des fichiers (tous formats)','点击添加视频':'Ajouter une vidéo',
      '存草稿':'Enregistrer brouillon','取消':'Annuler','发布':'Publier','保存修改':'Enregistrer',
      '提及':'Mentionner','链接':'Lien','字号':'Taille','颜色':'Couleur','添加表情':'Ajouter un emoji',
      '点击选择表情':'Choisir un emoji','上传自定义表情':'Téléverser un emoji',
      '评论':'Commentaires','还没有评论，来当第一个吧':'Aucun commentaire. Soyez le premier.',
      '友善地说点什么… Ctrl+Enter 发表':'Écrivez un commentaire… Ctrl+Enter','发送':'Envoyer','关闭':'Fermer',
      '复制全文':'Copier','点赞':'J’aime','已赞':'Aimé','已收藏':'Enregistré','引用':'Citer','转贴':'Republier',
      '私信':'Message','拉黑':'Bloquer','解除拉黑':'Débloquer','举报':'Signaler','编辑':'Modifier','删除':'Supprimer',
      '置顶':'Épingler','取消置顶':'Désépingler','开启评论区':'Activer les commentaires','仅作者可编辑':'Auteur seulement',
      '已关注':'Abonné','我':'Moi','关注动态':'Fil des abonnements','从头看最新帖子':'Dernières publications',
      '还没有关注的动态':'Aucune activité de vos abonnements','去关注一些人':'Suivez d’abord des personnes',
      '每 3 秒自动刷新':'Actualisation toutes les 3 s','最新动态':'Activité récente','登录':'Connexion',
      '注册':'Inscription','忘记密码':'Mot de passe oublié','账号':'Identifiant','密码':'Mot de passe',
      '注册并登录':'S’inscrire et se connecter','返回登录':'Retour connexion','安全问题（忘记密码时要用）':'Question de sécurité',
      '答案':'Réponse','还没有帖子，点右下角 ＋ 发第一条':'Aucune publication. Appuyez sur +.',
      '分类下还没有帖子':'Aucune publication dans cette catégorie','没有更多了':'Fin','正在加载…':'Chargement…',
      '没有可显示的帖子':'Aucune publication à afficher','从左侧选择一个联系人开始聊天':'Choisissez une conversation',
      '看主页':'Voir profil','输入消息… Ctrl+Enter 发送':'Écrivez un message… Ctrl+Enter','引用帖子':'Citer la publication',
      '附件':'Fichier','全部已读':'Tout marquer comme lu','还没有动态':'Aucune notification','从这里开始':'Commencer ici',
      '回到顶部':'Retour en haut','公开':'Public','私密':'Privé','仅指定的人可见':'Personnes sélectionnées',
      '可见范围':'Visibilité','选择可见用户':'Choisir les lecteurs','发起投票':'Créer un sondage',
      '发起评分':'Créer une note','修改投票':'Modifier le sondage','删除投票':'Supprimer le sondage',
      '修改评分':'Modifier la note','删除评分':'Supprimer la note','投票问题':'Question du sondage',
      '选项':'Option','添加选项':'Ajouter une option','结束时间（可留空）':'Fin (facultatif)','保存投票':'Enregistrer le sondage',
      '投票已结束':'Sondage terminé','你已经投过票了':'Vous avez déjà voté','投票':'Sondage','人参与':'votes',
      '评分':'Note','人评分':'notes','平均':'Moyenne','分':'étoiles','给这条帖子打分':'Noter cette publication',
      '提交评分':'Envoyer la note','自定义表情':'Emoji personnalisé','表情':'Emoji'
    }
  };
  let lang='zh-CN';
  try{const v=localStorage.getItem(LKEY);if(v&&PACKS[v])lang=v}catch(e){}
  const tr=s=>{const k=String(s==null?'':s).trim();return (PACKS[lang]&&PACKS[lang][k])||k};
  function applyLang(root){
    root=root||document;
    document.documentElement.lang=lang==='zh-TW'?'zh-Hant':lang==='en'?'en':lang==='fr'?'fr':'zh-CN';
    const sel=document.getElementById('langSel'); if(sel)sel.value=lang;
    root.querySelectorAll('[data-i18n]').forEach(el=>{
      const key=el.getAttribute('data-i18n');
      if(key)el.textContent=tr(key);
    });
    const selText='button,.chip,.menu>div,.st span,.pane h4,.tools button,.fld label,.ntab,.lnk,.pickrow span';
    root.querySelectorAll(selText).forEach(el=>{
      if(el.dataset.i18nSkip)return;
      if(el.children.length)return;
      const t=el.textContent.trim(); if(!t)return;
      const x=tr(t); if(x!==t)el.textContent=x;
    });
    root.querySelectorAll('[data-i18n-ph]').forEach(el=>{
      el.placeholder=tr(el.getAttribute('data-i18n-ph'));
    });
  }
  function setLang(v){
    if(!PACKS[v])return;
    lang=v; try{localStorage.setItem(LKEY,v)}catch(e){}
    applyLang(document);
    document.dispatchEvent(new CustomEvent('shizheng:lang',{detail:{lang:v}}));
  }
  document.addEventListener('change',e=>{if(e.target&&e.target.id==='langSel')setLang(e.target.value)});
  window.I18N={lang:()=>lang,tr,applyLang,setLang,packs:Object.keys(PACKS)};
  window.tr=tr; window.applyLang=applyLang;
})();
