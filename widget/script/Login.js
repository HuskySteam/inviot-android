 //var Host = "http://ser.inverteriot.com:4567";//
function msg(e,a,n) {
    layer.msg(e,{
        time: 3000, //5s后自动关闭
     }
     );
}

 function loginshow() {
     var titleen='Signing in...';
     var texten='moment please...';
     var titlezh='正在登录...';
     var textzh='请稍等...';
     var text,title;
     if (lang==0){
         title=titlezh;
         text=textzh;

     }else {
         title=titleen;
         text=texten;
     }
     api.showProgress({
         style: 'default',
         animationType: 'fade',
         title: title,
         text: text,
         modal: true
     });
 }//遮蔽层
function cooklogin() {
    isloc();
    if ($api.getStorage('cook') !=null) {
        var obj = $api.getStorage('cook');
        var user = obj.email;
        var p = obj.ps;

        var date = new Date()
        var dattiem=( dateFormat("YYYY-mm-dd HH:MM", date));
     if (user!=''){
        $.ajax({
            type: "post",//方法类型     //
            url: Host + '/Applogin.php',
            data: {"username": user, "password": p,"gettime":dattiem,},
            dataType: "json",
            success: function (result) {
                $api.setStorage('cook',result);
                if (result.sucessen == 'Successful login') {

                    loginshow();

                    openwindow('home_win','../html/home_win.html');
                }
                else {
                    if(lang==0){
                        msg(result.sucesszh);
                    }else {
                        msg(result.sucessen);
                    }

                }
            },
            error: function (result) {

            }
        });
    }else {
         alert('不等于空？')
     }

    };
    window.clearInterval(time);
}
function login() {
    isloc();
    var username = $("#username").val();
    var length = username.length;
    if(length>2){
        if (ischeckemail(username)==true) {
         var password = $("#password").val();
         if  (password.length>5){
         var pass=$.md5(password);
             var date = new Date()
         var dattiem=( dateFormat("YYYY-mm-dd HH:MM", date));
        $.ajax({
                 type: "post",//方法类型     //
                 url:Host+'/Applogin.php',
                 data:{"username":username,"password":pass,"gettime":dattiem,},
                 dataType:"json",
                 success:function(result) {
                    // msg(result.sucessen);
                  if(result.sucessen=='Successful login'){
                      $api.setStorage('cook',result);
                     openwindow('home_win','../html/home_win.html');
                  } else {
                      if(lang==0){
                          msg(result.sucesszh);
                      }else {
                          msg(result.sucessen);
                      }
                  }
                 },
                 error:function (result) {
                     if(lang==0){
                         msg('error'+result.sucesszh);
                     }else {
                         msg('error'+result.sucessen);
                     }
                 }
             });
     }else {
             if(lang==0){
                 msg("密码长度不够！");
             }else {
                 msg("The password is not long enough");
             }
             return;
         }
     }
    }else
    {  if(lang==0){
        msg("请输入！");
    }else {
        msg("Please input");
    }
      return;
    }
}
 function send(){
   var send = $("#email").val();
    if (ischeckemail(send)==true){
       $.ajax({
           type: "post",//方法类型     //
           url:Host+'/send.php',
           data:{"email":send,},
           dataType:"json",
           success:function(result) {
               if(lang==0){
                 msg(result.sucesszh);
               }else {
                 msg(result.sucessen);
               }
           },
           error:function (result) {
               msg('error'+result.sucessen);
           }
       });
       return
     }

 };
function reg() {
    var email = $("#email").val();
    var length = email.length;
    if(length>2){
        if (ischeckemail(email)==true){
            var password = $("#password").val();
            var PasswordCheck = $("#PasswordCheck").val();
            var yzm=$("#yzm").val();
            if(yzm.length>5){
                if(lang==0){
                    msg("验证码位数不对");
                }else {
                    msg("The veri code is wrong");
                }

            }
            if  (password.length>5){
            if  (PasswordCheck==password){
                 var pass=$.md5(password);
                $.ajax({
                    type: "post",//方法类型     //
                    url:Host+'/Reg.php',
                    data:{"email":email,"password":pass,"VeriCode":yzm},
                    dataType:"json",
                    success:function(result) {
                        if(lang==0){
                            msg(result.sucesszh);
                            openwindow('home_login','home_login.html');
                        }else {
                            msg(result.sucessen);
                            openwindow('home_login','home_login.html');
                        }
                    },
                    error:function (result) {
                        msg('error'+result.sucessen);
                    }
                });

            }else{
                if(lang==0){
                    msg("两个输入不同");
                }else {
                    msg("two inputs are different");
                }
            };
            }else{
                if(lang==0){
                    msg("密码长度不够");
                }else {
                    msg("The password is not long enough");
                }

            }
        }
    }else {
        if(lang==0){
            msg("请输入！");
        }else {
            msg("Please input");
        }

        return;
    }};
function update() {
    var email = $("#email").val();
    var length = email.length;
     if(length>2){
         if (ischeckemail(email)==true){
         $.ajax({
             type: "post",//方法类型     //
             url:Host+'/reset.php',
             data:{"email":email,},
             dataType:"json",
             success:function(result) {
                 if(lang==0){
                     msg(result.sucesszh);
                 }else {
                     msg(result.sucessen);
                 }
             },
             error:function (result) {
                 if(lang==0){
                     msg('error'+result.sucesszh);
                 }else {
                     msg('error'+result.sucessen);
                 }

             }
         });
         return
         }
     }else {
         if(lang==0){
             msg("请输入！");
         }else {
             msg("Please input");
         }
         return;
     }};
function ischeckemail(email){
        var reg = /^\w+((-\w+)|(\.\w+))*\@[A-Za-z0-9]+((\.|-)[A-Za-z0-9]+)*\.[A-Za-z0-9]+$/;
        isok= reg.test(email);
        if (!isok) {
           if(lang==0){
                msg("邮箱格式不正确！");
            }else {
                msg("The mailbox format is incorrect");
            }
            // document.getElementById("email").focus();
            return false;
        }
        else
        {
          return true;
        }

    }
