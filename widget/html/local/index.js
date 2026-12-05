
var Host = "http://ser.inverteriot.com:4567";//
var locHOst ="http://192.168.4.1";
var key = 'user';
var time;
/**
 * api.hideProgress() 关闭
 * api.showProgress();调用
 *
 * **/
function hex_to_bin(str) {
    let hex_array = [{key:0,val:"0000"},{key:1,val:"0001"},{key:2,val:"0010"},{key:3,val:"0011"},{key:4,val:"0100"},{key:5,val:"0101"},{key:6,val:"0110"},{key:7,val:"0111"},
        {key:8,val:"1000"},{key:9,val:"1001"},{key:'a',val:"1010"},{key:'b',val:"1011"},{key:'c',val:"1100"},{key:'d',val:"1101"},{key:'e',val:"1110"},{key:'f',val:"1111"}]

    let value=""
    for(let i=0;i<str.length;i++){
        for(let j=0;j<hex_array.length;j++){
            if(str.charAt(i).toLowerCase()== hex_array[j].key){
                value = value.concat(hex_array[j].val)
                break
            }
        }
    }

    return value
};
var language_pack = {
    now_lang : 0, // 0:ch,1:en
    loadProperties : function(new_lang){
        var self = this;
        var tmp_lang = '';
        if(new_lang == 0){
            tmp_lang = 'zh';
            $('body').removeClass('en').addClass('zh');
        }else{
            tmp_lang = 'en';
            $('body').removeClass('zh').addClass('en');
        }
        jQuery.i18n.properties({//加载资浏览器语言对应的资源文件
            name: 'strings', //资源文件名称
            path:'../../language/', //资源文件路径
            language: tmp_lang,
            cache: false,
            mode:'map', //用Map的方式使用资源文件中的值
            callback: function() {//加载成功后设置显示内容
                for(var i in $.i18n.map){
                    $('[data-lang="'+i+'"]').text($.i18n.map[i]);
                }
                document.title = $.i18n.map['string_title'];

                $('[data-i18n-placeholder]').each(function () {
                    $(this).attr('placeholder', $.i18n.prop($(this).data('i18n-placeholder')));
                });

                $('[data-i18n-value]').each(function () {
                    $(this).val($.i18n.prop($(this).data('i18n-value')));
                });
            }
        });
        self.now_lang = new_lang;
    }
};
$(document).ready(function(){
    // language_pack.loadProperties(0);
    //  var type =$api.getStorage('language');
    // alert($api.getStorage('language').name);
    // if ($api.getStorage('language') ==null) {
    // 	language('chinese',true);
    // }else {
    // }
    var type =$api.getStorage('language');
    if(type.name=='english'&& type.lei==true){
        language_pack.loadProperties(1);//英文
        lang=1;
    }
    else {
        language_pack.loadProperties(0);//默认中文
        lang=0;
    }

    // $('#J_lang_switch').click(function(){
    // 	var new_lang;
    // 	if(language_pack.now_lang == 0){
    // 		new_lang = 1;
    // 	}else{
    // 		new_lang = 0;
    // 	}
    // 	language_pack.loadProperties(new_lang);
    // });
});
function toDecimal(x) {
    var f = parseFloat(x);
    if (isNaN(f)) {
        return;
    }
    f = Math.round(x*100)/100;
    return f;
}
// function Arealtime(id) {
//     var lei=id.substring(0,2);
//     var obj = $api.getStorage('cook');
//     var user = obj.email;
//     var userid = obj.id;
//     var P=obj.p;
//     var L=obj.L;
//     var t1=id.substring(2,13);
//     var p2=P.substring(2,24);
//     var p4=$.md5(user+userid);
//     var pl=L.substring(2,24);
//     var K=$.md5(user+userid+id+P+p2+t1+p4+pl+L);
//     $.ajax({
//         type: "post",//方法类型
//         url:Host+'/Arealtime.php',
//         data:{"cid":id,
//             "id":userid,
//             "user":user,
//             "p":P,
//             "K":K},
//         dataType:"json",
//         success:function(result) {
//             if(result.sucessen=='sucessen'){
//                 if(lei=='01'){
//
//                 }
//                 if(lei=='02'){
//
//                 }
//                 if(lei=='03'){
//
//                 }
//                 if(lei=='04'){
//
//                 }
//                 result.data
//
//             }
//             else {
//                 msg(result.sucessen);
//             }
//         },
//         error:function (result) {
//             msg('error'+result.sucessen);
//         }
//
//     });
//
// }//实时数据查询请求；
function ASetList(id) {
    time = window.setInterval(refreshCount, 2000);
    var I = 0;
    function refreshCount() {
        var lei=id.substring(0,2);

        $.ajax({
            type: "get",//方法类型
            url:locHOst+'/setlist',
            data:{},
            dataType:"json",
            success:function(result) {

                    if(lei=='01'){
                        inverterSet(result.data);

                    }
                    if(lei=='02'){
                        IntegratedMachineSet(result.data);

                    }
                    if(lei=='03'){
                        mpptsetlinst(result.data);
                    }
                    if(lei=='04'){
                        mpptsetlinst(result.data);

                    }
                    I=I+1;
                    if(I>5) {
                        window.clearInterval(time);

                }

            },
            error:function (result) {
              //  msg('error'+result.sucessen);
            }

        });

    } //设置信息读取请求
}
function strto1(str) {
    var Querycode=str.substring(0,4);
    if(Querycode=='0103'){
        var gongzuomoshi=str.substring(46,50); //工作模式
        //dianya=parseInt(dianya,16)/100;
        var dianchishuliang=str.substring(38,42); //电池节数；
        var chongdiandianya=str.substring(54,58); //充电电压 ？

        var chongdiandianliu=str.substring(62,66); //充电电流 ？

        var dianchidiyabaohu=str.substring(82,86); //电池低压保护
        var dianchidiyahuifu=str.substring(86,90); //电池低压保护

    }
}
function inverter(str) {
    var zt='';
    var	ico=0;
    var Querycode=str.substring(0,4);
    if(Querycode=='0104'){
        var dianya=str.substring(6,10); //市电电压
        dianya=parseInt(dianya,16)/10;
        var dianchidianya=str.substring(34,38); //电池电压
        dianchidianya=parseInt(dianchidianya,16)/10;
        var shuchudianya=str.substring(14,18);//输出电压
        shuchudianya=parseInt(shuchudianya,16)/10;
        var shuchupinlv=str.substring(18,22);//输出频率
        shuchupinlv=parseInt(shuchupinlv,16)/10;
        var shuchufuzai=str.substring(30,34);//输出负载
        shuchufuzai=parseInt(shuchufuzai,16);
        var pinlv=str.substring(10,14);  //频率
        pinlv=parseInt(pinlv,16)/10;
        var chongdiandianliu=str.substring(38,42);//充电电流

        chongdiandianliu=parseInt(chongdiandianliu,16)/10;
        var dianchirongliang=str.substring(42,46);//电池容量
        dianchirongliang=parseInt(dianchirongliang,16);
        var zhuangtai=str.substring(146,150);//运行状态；
        zhuangtai=parseInt(zhuangtai,16);
        if (lang==0){
            if(zhuangtai=='1'){zt='逆变器过流关机';  }
            if(zhuangtai=='2'){zt='逆变器短路关机';  }
            if(zhuangtai=='3'){zt='逆变器过载关机';  }
            if(zhuangtai=='4'){zt='逆变器过温关机';  }
            if(zhuangtai=='5'){zt='逆变器电池高压关机';  }
            if(zhuangtai=='6'){zt='逆变器电池低压关机';  }
            if(zhuangtai=='7'){zt='逆变器相序错误';  }
            if(zhuangtai=='8'){zt='逆变器输出电压低';  }
            if(zhuangtai=='9'){zt='逆变器Eco待机';  }
            if(zhuangtai=='10'){zt='逆变器逆变故障';  }
            if(zhuangtai=='11'){zt='逆变器继电器故障';  }
            if(zhuangtai=='12'){zt='逆变器充电故障';  }
            if(zhuangtai=='13'){zt='电池温度过高';  }
            if(zhuangtai=='14'){zt='电源故障';  }
            if(zhuangtai=='15'){zt='风扇故障';  }
            if(zhuangtai=='16'){zt='电池异常';  }
            if(zhuangtai=='17'){zt='电池低压告警';  }
            if(zhuangtai=='18'){zt='电池电压高';  }
            if(zhuangtai=='19'){zt='电池电压低';  }
            if(zhuangtai=='20'){zt='市电电压异常';  }
            if(zhuangtai=='21'){zt='市电频率异常';  }
            if(zhuangtai=='22'){zt='输出关闭';  }
            if(zhuangtai=='23'){zt='充电关闭';  }
            if(zhuangtai=='24'){zt='远程关机';  }
            if(zhuangtai=='25'){zt='远程禁止充电';  }
            if(zhuangtai=='256'){zt='系统正常';ico=1;}
            if(zhuangtai=='257'){zt='市电正常';ico=1;}
            if(zhuangtai=='258'){zt='市电充电中';ico=1;}
            if(zhuangtai=='259'){zt='太阳能充电中';ico=1;}
            if(zhuangtai=='260'){zt='市电太阳能同时充电';ico=1;}
            if(zhuangtai=='261'){zt='逆变开启';ico=1;}
            if(zhuangtai=='262'){zt='市电正常/逆变输出';ico=1;}
            if(zhuangtai=='263'){zt='电池浮充中';ico=1;}
            if(zhuangtai=='264'){zt='电池均充中';ico=1;}
            if(zhuangtai=='265'){zt='风扇开启';ico=1;}
            if(zhuangtai=='266'){zt='远程开机';ico=1;}
            if(zhuangtai=='267'){zt='远程开启充电';ico=1;}
            if(zhuangtai=='0'){zt='正常';ico=1;}
        }else {
            if(zhuangtai=='1'){zt='Over current off';  }
            if(zhuangtai=='2'){zt='Short circuit off';  }
            if(zhuangtai=='3'){zt='Overload off';  }
            if(zhuangtai=='4'){zt='Over temperature off';  }
            if(zhuangtai=='5'){zt='Battery high volt off';  }
            if(zhuangtai=='6'){zt='Battery low volt off';  }
            if(zhuangtai=='7'){zt='Phase sequence error';  }
            if(zhuangtai=='8'){zt='Output volt too low';  }
            if(zhuangtai=='9'){zt='Eco standby';  }
            if(zhuangtai=='10'){zt='Inverter abnormal';  }
            if(zhuangtai=='11'){zt='Relay/SCR abnormal';  }
            if(zhuangtai=='12'){zt='Charger abnormal';  }
            if(zhuangtai=='13'){zt='Battery over temp.';  }
            if(zhuangtai=='14'){zt='Power abnormal';  }
            if(zhuangtai=='15'){zt='Fan abnormal';  }
            if(zhuangtai=='16'){zt='Battery abnormal';  }
            if(zhuangtai=='17'){zt='Battery low volt';  }
            if(zhuangtai=='18'){zt='Battery high volt';  }
            if(zhuangtai=='19'){zt='Battery too low';  }
            if(zhuangtai=='20'){zt='Abnormal input volt';  }
            if(zhuangtai=='21'){zt='abnormal input freq';  }
            if(zhuangtai=='22'){zt='Output off';  }
            if(zhuangtai=='23'){zt='Charge off';  }
            if(zhuangtai=='24'){zt='Remote shutdown';  }
            if(zhuangtai=='25'){zt='Remote dis charging';  }
            if(zhuangtai=='256'){zt='System normal';ico=1;}
            if(zhuangtai=='257'){zt='AC input normal';ico=1;}
            if(zhuangtai=='258'){zt='AC charging';ico=1;}
            if(zhuangtai=='259'){zt='Solar charging';ico=1;}
            if(zhuangtai=='260'){zt='AC & Solar charging';ico=1;}
            if(zhuangtai=='261'){zt='Inverter On';ico=1;}
            if(zhuangtai=='262'){zt='AC normal/Inverter out';ico=1;}
            if(zhuangtai=='263'){zt='Floating charging';ico=1;}
            if(zhuangtai=='264'){zt='Equally charging';ico=1;}
            if(zhuangtai=='265'){zt='Fan run';ico=1;}
            if(zhuangtai=='266'){zt='Remote turn on';ico=1;}
            if(zhuangtai=='267'){zt='Remote charger on';ico=1;}
            if(zhuangtai=='0'){zt='Normal';ico=1;}
        }

        if(ico=='1'){
            document.getElementById("zhuangtai").setAttribute("class","ico1");
            $("#zhuangtai").text(zt);//等于1是正常状态
        }
        if(ico=='0'){
            document.getElementById("zhuangtai").setAttribute("class","ico0");
            $("#zhuangtai").text(zt);
        }
        $("#shidiandianya").text(toDecimal(dianya));
        $("#shidianpinlv").text(toDecimal(pinlv));
        $("#dianchidianya").text(toDecimal(dianchidianya));
        $("#chongdiandianliu").text('--');
        $("#dianchirongliang").text(toDecimal(dianchirongliang));
        $("#shuchudianya").text(toDecimal(shuchudianya));
        $("#shuchupinlv").text(toDecimal(shuchupinlv));
        $("#shuchufuzai").text(toDecimal(shuchufuzai));

    }
}//invertertime //逆变器实时数据OK；
function inverterSet(str) {
    var Querycode=str.substring(0,4);
    if(Querycode=='0103') {
        var gongzuomoshi=str.substring(46,50);//工作模式
        gongzuomoshi=parseInt(gongzuomoshi,16);
        var dianchileixing=str.substring(50,54);//电池类型
        dianchileixing=parseInt(dianchileixing,16);
        // var dianchishuliang=str.substring(38,42);//电池数量
        // dianchishuliang=parseInt(dianchishuliang,16)/10;
        var chongdiandianya=str.substring(54,58);//充电电压
        chongdiandianya=parseInt(chongdiandianya,16)/10;

        var chogndiandianliu=str.substring(62,66);//充电电流
        chogndiandianliu=parseInt(chogndiandianliu,16);
        var diyabaohu=str.substring(82,86);//低压保护
        diyabaohu=parseInt(diyabaohu,16)/10;

        var diyahuifu=str.substring(86,90);//低压回复
        diyahuifu=parseInt(diyahuifu,16)/10;

        // var nibianqikaiguan=str.substring(116,118);//逆变器开关
        // nibianqikaiguan=parseInt(nibianqikaiguan,16);
        var nbzlscstr=str.substring(114,118);
        nbzlscstr=hex_to_bin(nbzlscstr);

        var nibianqikaiguan=nbzlscstr.substring(15,16);

        var xitongshengyin=str.substring(42,46);//蜂鸣器
        xitongshengyin=parseInt(xitongshengyin,16);
        if(lang==0){
            if(dianchileixing==1){dianchileixing='铅酸免维';}
            if(dianchileixing==2){dianchileixing='铅酸胶体';}
            if(dianchileixing==0){dianchileixing='铅酸液体';}
            if(dianchileixing==3){dianchileixing='锂电电池';}

            if(gongzuomoshi=='0'){gongzuomoshi='市电优先';}
            if(gongzuomoshi=='1'){gongzuomoshi='电池优先';}
            if(gongzuomoshi=='2'){gongzuomoshi='节能模式';}
            if(gongzuomoshi=='3'){gongzuomoshi='发电模式';}
            if(gongzuomoshi=='4'){gongzuomoshi='无人模式';}
        }else {
            if(dianchileixing==1){dianchileixing='AGM';}
            if(dianchileixing==2){dianchileixing='GEL';}
            if(dianchileixing==0){dianchileixing='SLA';}
            if(dianchileixing==3){dianchileixing='LI-ON';}

            if(gongzuomoshi=='0'){gongzuomoshi='Line Priority Mode';}
            if(gongzuomoshi=='1'){gongzuomoshi='Battery Priority Mode';}
            if(gongzuomoshi=='2'){gongzuomoshi='ECO  Mode';}
            if(gongzuomoshi=='3'){gongzuomoshi='Generator Mode';}
            if(gongzuomoshi=='4'){gongzuomoshi='Unattended Mode';}
        }
        $("#workinMode").text(gongzuomoshi);
        $("#batteryType").text(dianchileixing);
        $("#nb-chongdiandianya").val(chongdiandianya+'V');
        $("#nb-chongdiandianliu").val(chogndiandianliu +'%');
        $("#nb-dianchibaohu").val(diyabaohu+'V');
        $("#nb-dianchihuifu").val(diyahuifu+'V');

        if (nibianqikaiguan=='1'){  $('#shuchu').prop('checked',true)}
        if (nibianqikaiguan=='0'){  $('#shuchu').prop('checked',false)}
        if (xitongshengyin=='1'){  $('#systemshengyin').prop('checked',true)}
        if (xitongshengyin=='0'){  $('#systemshengyin').prop('checked',false)}


    }
}//invertertime //设置参数数据OK；
function IntegratedMachine(str) {
    var zt='';
    var	ico=0;
    var Querycode=str.substring(0,4);
    if(Querycode=='0104'){
        var dianya=str.substring(6,10); //市电电压
        dianya=parseInt(dianya,16)/10;
        var dianchidianya=str.substring(34,38); //电池电压
        dianchidianya=parseInt(dianchidianya,16)/10;
        var shuchudianya=str.substring(14,18);//输出电压
        shuchudianya=parseInt(shuchudianya,16)/10;
        var pvdinya=str.substring(66,70);//pv电压
        pvdinya=parseInt(pvdinya,16)/10;
        var shuchufuzai=str.substring(30,34);//输出负载
        shuchufuzai=parseInt(shuchufuzai,16);
        var chongdiandianliu=str.substring(38,42);//充电电流
        chongdiandianliu=parseInt(chongdiandianliu,16)/10;
        var pinlv=str.substring(10,14);  //频率
        pinlv=parseInt(pinlv,16)/10;
        var dianchirongliang=str.substring(42,46);//电池容量
        dianchirongliang=parseInt(dianchirongliang,16);
        var dianchiwendu=str.substring(62,66); //电池温度;
        dianchiwendu=parseInt(dianchiwendu,16)/10;
        if(dianchiwendu>99){dianchiwendu='--'}
        else{dianchiwendu=dianchiwendu};
        var shuchupinlv=str.substring(18,22);//输出频率
        shuchupinlv=parseInt(shuchupinlv,16)/10;
        var zhuangtai=str.substring(146,150);//运行状态；
        zhuangtai=parseInt(zhuangtai,16);
        var pvdianliu=str.substring(70,74);//pv电流
        pvdianliu=parseInt(pvdianliu,16)/10;
        var pvchongdiandianliu=str.substring(78,82);//pv充电电流
        pvchongdiandianliu=parseInt(pvchongdiandianliu,16)/10;
        var pvgonglv=dianchidianya*pvchongdiandianliu;
        var rifadianliang=str.substring(98,106);
        rifadianliang=parseInt(rifadianliang,16);
        rifadianliang=rifadianliang/1000;
        var zongfadianliang=str.substring(106,114);
        zongfadianliang=parseInt(zongfadianliang,16);
        zongfadianliang=zongfadianliang/1000;
        if(lang==0){
            if(zhuangtai=='1'){zt='逆变器过流关机';  }
            if(zhuangtai=='2'){zt='逆变器短路关机';  }
            if(zhuangtai=='3'){zt='逆变器过载关机';  }
            if(zhuangtai=='4'){zt='逆变器过温关机';  }
            if(zhuangtai=='5'){zt='逆变器电池高压关机';  }
            if(zhuangtai=='6'){zt='逆变器电池低压关机';  }
            if(zhuangtai=='7'){zt='逆变器相序错误';  }
            if(zhuangtai=='8'){zt='逆变器输出电压低';  }
            if(zhuangtai=='9'){zt='逆变器Eco待机';  }
            if(zhuangtai=='10'){zt='逆变器逆变故障';  }
            if(zhuangtai=='11'){zt='逆变器继电器故障';  }
            if(zhuangtai=='12'){zt='逆变器充电故障';  }
            if(zhuangtai=='13'){zt='电池温度过高';  }
            if(zhuangtai=='14'){zt='电源故障';  }
            if(zhuangtai=='15'){zt='风扇故障';  }
            if(zhuangtai=='16'){zt='电池异常';  }
            if(zhuangtai=='17'){zt='电池低压告警';  }
            if(zhuangtai=='18'){zt='电池电压高';  }
            if(zhuangtai=='19'){zt='电池电压低';  }
            if(zhuangtai=='20'){zt='市电电压异常';  }
            if(zhuangtai=='21'){zt='市电频率异常';  }
            if(zhuangtai=='22'){zt='输出关闭';  }
            if(zhuangtai=='23'){zt='充电关闭';  }
            if(zhuangtai=='24'){zt='远程关机';  }
            if(zhuangtai=='25'){zt='远程禁止充电';  }
            if(zhuangtai=='256'){zt='系统正常';ico=1;}
            if(zhuangtai=='257'){zt='市电正常';ico=1;}
            if(zhuangtai=='258'){zt='市电充电中';ico=1;}
            if(zhuangtai=='259'){zt='太阳能充电中';ico=1;}
            if(zhuangtai=='260'){zt='市电太阳能同时充电';ico=1;}
            if(zhuangtai=='261'){zt='逆变开启';ico=1;}
            if(zhuangtai=='262'){zt='市电正常/逆变输出';ico=1;}
            if(zhuangtai=='263'){zt='电池浮充中';ico=1;}
            if(zhuangtai=='264'){zt='电池均充中';ico=1;}
            if(zhuangtai=='265'){zt='风扇开启';ico=1;}
            if(zhuangtai=='266'){zt='远程开机';ico=1;}
            if(zhuangtai=='267'){zt='远程开启充电';ico=1;}
            if(zhuangtai=='0'){zt='正常';ico=1;}
        }else{
            if(zhuangtai=='1'){zt='Over current off';  }
            if(zhuangtai=='2'){zt='Short circuit off';  }
            if(zhuangtai=='3'){zt='Overload off';  }
            if(zhuangtai=='4'){zt='Over temperature off';  }
            if(zhuangtai=='5'){zt='Battery high volt off';  }
            if(zhuangtai=='6'){zt='Battery low volt off';  }
            if(zhuangtai=='7'){zt='Phase sequence error';  }
            if(zhuangtai=='8'){zt='Output volt too low';  }
            if(zhuangtai=='9'){zt='Eco standby';  }
            if(zhuangtai=='10'){zt='Inverter abnormal';  }
            if(zhuangtai=='11'){zt='Relay/SCR abnormal';  }
            if(zhuangtai=='12'){zt='Charger abnormal';  }
            if(zhuangtai=='13'){zt='Battery over temp.';  }
            if(zhuangtai=='14'){zt='Power abnormal';  }
            if(zhuangtai=='15'){zt='Fan abnormal';  }
            if(zhuangtai=='16'){zt='Battery abnormal';  }
            if(zhuangtai=='17'){zt='Battery low volt';  }
            if(zhuangtai=='18'){zt='Battery high volt';  }
            if(zhuangtai=='19'){zt='Battery too low';  }
            if(zhuangtai=='20'){zt='Abnormal input volt';  }
            if(zhuangtai=='21'){zt='abnormal input freq';  }
            if(zhuangtai=='22'){zt='Output off';  }
            if(zhuangtai=='23'){zt='Charge off';  }
            if(zhuangtai=='24'){zt='Remote shutdown';  }
            if(zhuangtai=='25'){zt='Remote dis charging';  }
            if(zhuangtai=='256'){zt='System normal';ico=1;}
            if(zhuangtai=='257'){zt='AC input normal';ico=1;}
            if(zhuangtai=='258'){zt='AC charging';ico=1;}
            if(zhuangtai=='259'){zt='Solar charging';ico=1;}
            if(zhuangtai=='260'){zt='AC & Solar charging';ico=1;}
            if(zhuangtai=='261'){zt='Inverter On';ico=1;}
            if(zhuangtai=='262'){zt='AC normal/Inverter out';ico=1;}
            if(zhuangtai=='263'){zt='Floating charging';ico=1;}
            if(zhuangtai=='264'){zt='Equally charging';ico=1;}
            if(zhuangtai=='265'){zt='Fan run';ico=1;}
            if(zhuangtai=='266'){zt='Remote turn on';ico=1;}
            if(zhuangtai=='267'){zt='Remote charger on';ico=1;}
            if(zhuangtai=='0'){zt='Normal';ico=1;}
        }

        if(ico=='1'){
            document.getElementById("zhuangtai").setAttribute("class","ico1");
            $("#zhuangtai").text(zt);//等于1是正常状态
        }
        if(ico=='0'){
            document.getElementById("zhuangtai").setAttribute("class","ico0");
            $("#zhuangtai").text(zt);
        }
        $("#shidiandianya").text(toDecimal(dianya));
        $("#shidianpinlv").text(toDecimal(pinlv));
        $("#chongdiandianliu").text('--');
        $("#pvdianya").text(toDecimal(pvdinya));
        $("#pvgonglv").text(toDecimal(pvgonglv));
        $("#pvchongdiandianliu").text(toDecimal(pvchongdiandianliu));
        $("#dianchidianya").text(toDecimal(dianchidianya));
        $("#dianchirongliang").text(toDecimal(dianchirongliang));
        $("#dianchiwendu").text(toDecimal(dianchiwendu));
        $("#shuchudianya").text(toDecimal(shuchudianya));
        $("#shuchupinlv").text(toDecimal(shuchupinlv));
        $("#shuchufuzai").text(toDecimal(shuchufuzai));
        $("#rifadianliang").text(toDecimal(rifadianliang));
        $("#zongfadianliang").text(toDecimal(zongfadianliang));
    }
}//IntegratedMachine 一体机实时数据解码OK；
function IntegratedMachineSet(str) {
    var Querycode=str.substring(0,4);
    if(Querycode=='0103'){
        var gongzuozhuangtai=str.substring(46,50);//工作状态
        gongzuozhuangtai=parseInt(gongzuozhuangtai,16);
        var dianchileixing=str.substring(50,54);//电池类型
        dianchileixing=parseInt(dianchileixing,16);
        var chongdiandianya=str.substring(54,58);//充电电压
        chongdiandianya=parseInt(chongdiandianya,16)/10;
        var chongdiandianliu=str.substring(62,66);//逆变器充电电流
        chongdiandianliu=parseInt(chongdiandianliu,16);
        var guoyabaohu=str.substring(74,78);//过压保护电压
        guoyabaohu=parseInt(guoyabaohu,16)/10;
        var guoyahuifu=str.substring(78,82);//过压恢复电压
        guoyahuifu=parseInt(guoyahuifu,16)/10;
        var diyabaohu=str.substring(82,86);//低压保护
        diyabaohu=parseInt(diyabaohu,16)/10;
        var diyahuifu=str.substring(86,90);//低压恢复
        diyahuifu=parseInt(diyahuifu,16)/10;
        var xitongshengyin=str.substring(42,46);//蜂鸣器
        xitongshengyin=parseInt(xitongshengyin,16);
        var pvchogndiandianliu=str.substring(150,154);//太阳能充电电流
        pvchogndiandianliu=parseInt(pvchogndiandianliu,16)/10;
        // var nibianqikaiguan=str.substring(116,118);//逆变器开关
        // nibianqikaiguan=parseInt(nibianqikaiguan,16);
        // //var zhiliushuchu=str.substring(138,142);//直流输出控制
        // var zhiliushuchu=str.substring(114,116);//直流输出控制
        // //alert(zhiliushuchu);
        // zhiliushuchu=parseInt(zhiliushuchu,16);
        var nbzlscstr=str.substring(114,118);
        nbzlscstr=hex_to_bin(nbzlscstr);
        var zhiliushuchu=nbzlscstr.substring(7,8);
        var nibianqikaiguan=nbzlscstr.substring(15,16);

        if(lang==0){
            if(dianchileixing==1){dianchileixing='铅酸免维';}
            if(dianchileixing==2){dianchileixing='铅酸胶体';}
            if(dianchileixing==0){dianchileixing='铅酸液体';}
            if(dianchileixing==3){dianchileixing='锂电电池';}
            if (zhiliushuchu=='1'){  $('#zhiliushuc').prop('checked',true)}
            if (zhiliushuchu=='0'){  $('#zhiliushuc').prop('checked',false)}
            if (nibianqikaiguan=='1'){  $('#shuchu').prop('checked',true)}
            if (nibianqikaiguan=='0'){  $('#shuchu').prop('checked',false)}
            if (xitongshengyin=='1'){  $('#systemshengyin').prop('checked',true)}
            if (xitongshengyin=='0'){  $('#systemshengyin').prop('checked',false)}

            if(gongzuozhuangtai=='0'){gongzuozhuangtai='市电优先';}
            if(gongzuozhuangtai=='1'){gongzuozhuangtai='电池优先';}
            if(gongzuozhuangtai=='2'){gongzuozhuangtai='节能模式';}
            if(gongzuozhuangtai=='3'){gongzuozhuangtai='发电模式';}
            if(gongzuozhuangtai=='4'){gongzuozhuangtai='无人模式';}
        }else {
            if(dianchileixing==1){dianchileixing='AGM';}
            if(dianchileixing==2){dianchileixing='GEL';}
            if(dianchileixing==0){dianchileixing='SLA';}
            if(dianchileixing==3){dianchileixing='LI-ON';}
            if (zhiliushuchu=='1'){  $('#zhiliushuc').prop('checked',true)}
            if (zhiliushuchu=='0'){  $('#zhiliushuc').prop('checked',false)}
            if (nibianqikaiguan=='1'){  $('#shuchu').prop('checked',true)}
            if (nibianqikaiguan=='0'){  $('#shuchu').prop('checked',false)}
            if (xitongshengyin=='1'){  $('#systemshengyin').prop('checked',true)}
            if (xitongshengyin=='0'){  $('#systemshengyin').prop('checked',false)}

            if(gongzuozhuangtai=='0'){gongzuozhuangtai='Line Priority Mode';}
            if(gongzuozhuangtai=='1'){gongzuozhuangtai='Battery Priority Mode';}
            if(gongzuozhuangtai=='2'){gongzuozhuangtai='ECO  Mode';}
            if(gongzuozhuangtai=='3'){gongzuozhuangtai='Generator Mode';}
            if(gongzuozhuangtai=='4'){gongzuozhuangtai='Unattended Mode';}
        }

        $("#workinMode").text(gongzuozhuangtai);
        $("#batteryType").text(dianchileixing);
        $("#yichongdiandianya").val(chongdiandianya +'V');
        $("#yinibianqiA").val(chongdiandianliu+'%');
        $("#yiguoyadianya").val(guoyabaohu+'V');
        $("#yiguoyahuifu").val(guoyahuifu+'V');
        $("#yidiyabaohu").val(diyabaohu+'V');
        $("#yidiyahuifu").val(diyahuifu+'V');
        $("#yitaiyangnengdianliu").val(pvchogndiandianliu+'A');
    }
}//一体机设置状态解码OK;
function mppttime(str){
    var Querycode=str.substring(0,6);
    if (Querycode=='01B301'){
        var pvVoltage=str.substring(12,16); //pv电压
        pvVoltage=parseInt(pvVoltage,16)/10;
        var dianchidianya=str.substring(16,20);//电池电压
        dianchidianya=parseInt(dianchidianya,16)/100;
        var chongdiandianliu=str.substring(20,24);// 充电电流
        chongdiandianliu=parseInt(chongdiandianliu,16)/100;
        var chongdiangonglv=dianchidianya*chongdiandianliu;//充电功率

        var  dianchiwendu=str.substring(32,36); //电池温度
        dianchiwendu=parseInt(dianchiwendu,16)*0.1;
        if(dianchiwendu>99){dianchiwendu='--'}
        else {dianchiwendu=toDecimal(dianchiwendu)}
        var rifadianliang=str.substring(40,48);//日发电量 32进制
        rifadianliang=parseInt(rifadianliang,16)/1000;
        var zongfadianliang=str.substring(48,56);//日发电量 32进制

        zongfadianliang=parseInt(zongfadianliang,16)/1000;

        var jianpai=zongfadianliang/1000*0.997;
        var zhuangtai=str.substring(6,8); //状态OK；
        var zhuangtaimsg='';
        var guzhanmamsg='';
        var ico=0;
        zhuangtai=parseInt(zhuangtai,16);
        zhuangtai=zhuangtai.toString(2);
        if(zhuangtai.length==1){zhuangtai='0000000'+zhuangtai};
        if(zhuangtai.length==2){zhuangtai='000000'+zhuangtai};
        if(zhuangtai.length==3){zhuangtai='00000'+zhuangtai};
        if(zhuangtai.length==4){zhuangtai='0000'+zhuangtai};
        if(zhuangtai.length==5){zhuangtai='000'+zhuangtai};
        if(zhuangtai.length==6){zhuangtai='00'+zhuangtai};
        if(zhuangtai.length==7){zhuangtai='0'+zhuangtai};
        var guzhangma=str.substring(10,12); //状态OK；
        guzhangma=parseInt(guzhangma,16);
        guzhangma=guzhangma.toString(2);


        if(guzhangma.length==1){guzhangma='0000000'+guzhangma};
        if(guzhangma.length==2){guzhangma='000000'+guzhangma};
        if(guzhangma.length==3){guzhangma='00000'+guzhangma};
        if(guzhangma.length==4){guzhangma='0000'+guzhangma};
        if(guzhangma.length==5){guzhangma='000'+guzhangma};
        if(guzhangma.length==6){guzhangma='00'+guzhangma};
        if(guzhangma.length==7){guzhangma='0'+guzhangma};

        var chongdianzhuangtai=str.substring(8,10); //状态OK；
        chongdianzhuangtai=parseInt(chongdianzhuangtai,16);
        chongdianzhuangtai=chongdianzhuangtai.toString(2);

        if(chongdianzhuangtai.length==1){chongdianzhuangtai='0000000'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==2){chongdianzhuangtai='000000'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==3){chongdianzhuangtai='00000'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==4){chongdianzhuangtai='0000'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==5){chongdianzhuangtai='000'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==6){chongdianzhuangtai='00'+chongdianzhuangtai};
        if(chongdianzhuangtai.length==7){chongdianzhuangtai='0'+chongdianzhuangtai};

        // guzhangma='10110101';
        if(lang==0){
            var str1;
            var str=zhuangtai.substring(7,8);
            if(str==1){
                zhuangtaimsg='电池错误' ;ico=0;
            }else{
                str=zhuangtai.substring(2,3);
                if(str==1){
                    zhuangtaimsg='内部过温';ico=0; }
                else{
                    str=zhuangtai.substring(0,1);
                    if(str==1){ zhuangtaimsg='电池过温';ico=0; }
                    else {
                        str=zhuangtai.substring(5,6);
                        if(str==1){ zhuangtaimsg='风扇故障';ico=0;}
                        else{
                            str=zhuangtai.substring(3,4);
                            if(str==1){ zhuangtaimsg='输出短路';ico=0; }
                            else {
                                str=zhuangtai.substring(6,7);
                                if(str==1){ zhuangtaimsg='电池过放';ico=0; }
                                else {

                                    str1=guzhangma.substring(2,3);

                                    if(str1==1){guzhanmamsg='电池过压';ico=0;}
                                    else	{
                                        str1=guzhangma.substring(3,4);
                                        if(str1==1){ guzhanmamsg='电池过充';ico=0;}
                                        else {
                                            str1=guzhangma.substring(0,1);
                                            if(str1==1){ guzhanmamsg='PV过压';ico=0;}
                                            else {

                                                str1=chongdianzhuangtai.substring(5,6);
                                                if(str1==1){guzhanmamsg='MPPT';ico=1;}
                                                else {
                                                    str1=chongdianzhuangtai.substring(7,8);
                                                    if(str1==1){guzhanmamsg='充电中';ico=1}
                                                    else {
                                                        guzhanmamsg='正常';ico=1;
                                                    }
                                                }


                                            }
                                        }
                                    }

                                }
                            }
                        }
                    }
                }

            }
        }else {
            var str1;
            var str=zhuangtai.substring(7,8);
            if(str==1)
            {	zhuangtaimsg='Battery identification error' ;ico=0;	}else{
                str=zhuangtai.substring(2,3);
                if(str==1){
                    zhuangtaimsg='Inside Over Temp';ico=0; }
                else{
                    str=zhuangtai.substring(0,1);
                    if(str==1){ zhuangtaimsg='Battery Over Temp';ico=0; }
                    else {
                        str=zhuangtai.substring(5,6);
                        if(str==1){ zhuangtaimsg='Fan abnormal';ico=0;}
                        else{
                            str=zhuangtai.substring(3,4);
                            if(str==1){ zhuangtaimsg='Output short';ico=0; }
                            else {
                                str=zhuangtai.substring(6,7);
                                if(str==1){ zhuangtaimsg='Battery Volt too low';ico=0; }
                                else {

                                    str1=guzhangma.substring(2,3);

                                    if(str1==1){guzhanmamsg='Battery over volt';ico=0;}
                                    else	{
                                        str1=guzhangma.substring(3,4);
                                        if(str1==1){ guzhanmamsg='Battery over chargering';ico=0;}
                                        else {
                                            str1=guzhangma.substring(0,1);
                                            if(str1==1){ guzhanmamsg='PV over volt.';ico=0;}
                                            else {

                                                str1=chongdianzhuangtai.substring(5,6);
                                                if(str1==1){guzhanmamsg='MPPT ';ico=1;}
                                                else {
                                                    str1=chongdianzhuangtai.substring(7,8);
                                                    if(str1==1){guzhanmamsg='MPPT charging';ico=1}
                                                    else {
                                                        guzhanmamsg='Normal';ico=1;
                                                    }
                                                }


                                            }
                                        }
                                    }

                                }
                            }
                        }
                    }
                }

            }
        }
        $("#pvdianya").text(toDecimal(pvVoltage));
        $("#dianchidianya").text(toDecimal(dianchidianya));
        $("#chongdiandianliu").text(toDecimal(chongdiandianliu));
        $("#chongdiangonglv").text(toDecimal(chongdiangonglv));
        $("#wendu").text(dianchiwendu);
        $("#rifadianliang").text(toDecimal(rifadianliang));
        $("#fadianzongling").text(toDecimal(zongfadianliang));
        $("#jianpai").text(toDecimal(jianpai));
        if(ico=='0'){
            document.getElementById("zhuangtai").setAttribute("class","ico0");
            $("#zhuangtai").text(zhuangtaimsg+guzhanmamsg);
        }
        else {
            document.getElementById("zhuangtai").setAttribute("class","ico1");
            $("#zhuangtai").text(guzhanmamsg+zhuangtaimsg);
        }

    }

}//mppt实时状态解码OK
function mpptsetlinst(str) {
    var Querycode=str.substring(0,6);
    if (Querycode=='01B201'){
        var dianchishuliang=str.substring(10,12);//电池数量
        dianchishuliang=parseInt(dianchishuliang,16);
        var chongdianV=str.substring(26,30);//用的浮充
        chongdianV=parseInt(chongdianV,16)/100;
        var chongdiandA=str.substring(38,42);//用的最大限制电流
        chongdiandA=parseInt(chongdiandA,16)/100;
        var gyabaohu=str.substring(54,58);//过压保护
        gyabaohu=parseInt(gyabaohu,16)/100;
        var gyahuifu=str.substring(58,62);//过压恢复?
        gyahuifu=parseInt(gyahuifu,16)/100;
        var dyahuifu=str.substring(50,54);//低压恢复
        dyahuifu=parseInt(dyahuifu,16)/100;
        var dyabaohu=str.substring(30,34);//低压保护
        dyabaohu=parseInt(dyabaohu,16)/100;
        var Batterytype=str.substring(6,8);//电池类型
        Batterytype=parseInt(Batterytype,16);
        var dcdcstr=str.substring(13,14);//dcdc状态
        if(lang==0){
            if(Batterytype==0){Batterytype='铅酸免维';}
            if(Batterytype==1){Batterytype='铅酸胶体';}
            if(Batterytype==2){Batterytype='铅酸液体';}
            if(Batterytype==3){Batterytype='锂电电池';}
        }else{
            if(Batterytype==0){Batterytype='AGM';}
            if(Batterytype==1){Batterytype='GEL';}
            if(Batterytype==2){Batterytype='SLA';}
            if(Batterytype==3){Batterytype='LI-ON';}
        }

        // 充电电压=parseInt(充电电压,16)/100;
        var datetime1=str.substring(78,86);//时间控制1；
        datetime1=datetime(datetime1);
        var datetime2=str.substring(86,94);//时间控制2；
        datetime2=datetime(datetime2);
        $("#batteryType").text(Batterytype);
        $("#mppt-dianchishu").val(dianchishuliang);
        $("#mppt-chongdiandianya").val(chongdianV+'V');
        $("#mppt-chongdiandianliu").val(chongdiandA+'A');
        $("#mppt-guoyabaohu").val(gyabaohu+'V');
        $("#mppt-guoyahuifu").val(gyahuifu+'V');
        $("#mppt-diyabaohu").val(dyabaohu+'V');
        $("#mppt-diyahuifudianya").val(dyahuifu+'V');
        $("#timeBtnx").text(datetime1);
        $("#timeBtn1x").text(datetime2);

        if (dcdcstr=='1'){  $('#changguan').prop('checked',true)}
        if (dcdcstr=='0'){  $('#changguan').prop('checked',false)}


    }
}//设置解码OK



function datetime(str) {
    var array= [];
    var h1=str.substring(0,2);
    var h2=str.substring(2,4);
    var h3=str.substring(4,6);
    var h4=str.substring(6,8);
    h1=parseInt(h1,16);
    h2=parseInt(h2,16);
    h3=parseInt(h3,16);
    h4=parseInt(h4,16);
    array.splice(0,0,h1);
    array.splice(1,0,h2);
    array.splice(3,0,':');
    array.splice(4,0,h3);
    array.splice(5,0,h4);
    var str=array.join('');
    // str = str.replace(/,/g, "");
    str.replace();
    return str;

} //时间解码函数；
function show() {
    api.showProgress({
        style: 'default',
        animationType: 'fade',
        title: '正在设置...',
        text: '请稍等...',
        modal: true
    });
}//遮蔽层
function wifi_getstate() {
    var obj = $api.getStorage('wifidate');
    var ssid = obj.SSid_name;
    var pw = obj.wifi_pw;
    $.ajax({
        type: "get",//方法类型
        url:locHOst+'/get',
        data:{"SSID":ssid,
            "PSK":pw,},
        dataType:"json",
        success:function(result) {

            if(result.wifistate==0){
                $("#text_text").text("连接失败");
                // window.clearInterval(wifitime);
                $("#netSet").css("display",'none');
                return;
            }
            if(result.wifistate==3){
                $("#text_text").text("没有找到SSID");
                $("#netSet").css("display",'none');
                // window.clearInterval(wifitime);
                return;
            }
            if(result.intelnetstate==0){
                $("#text_text").text("网络不通");
                $("#netSet").css("display",'none');
                // window.clearInterval(wifitime);
                return;
            }
            if(result.serverstate==0){
                $("#text_text").text("server连接失败");
                $("#netSet").css("display",'none');
                // window.clearInterval(wifitime);
                return;
            }



            if (result.intelnetstate=='1'){
                if(result.wifistate=='1'){
                    $("#text_text").text("连接成功");
                    // window.clearInterval(wifitime);
                    if(result.serverstate=='1'){
                        $("#netSet").css("display",'none');
                        $("#NetOK").css("display","block");
                        $("#wancheng").css("display","block");
                        var wifidate={}
                        wifidate.cpuid=result.cpuid;
                        $api.setStorage('wifidate',wifidate);
                        window.clearInterval(wifitime);
                    }

                }}
        },
        error:function (result) {
            //$("#text_text").text("Connection Failure");
            //msg('error'+result.sucessen);
        }
    });
    // window.clearInterval(wifitime);
}
function wifi_set() {
    var obj = $api.getStorage('wifidate');
    var ssid = obj.SSid_name;
    var pw = obj.wifi_pw;
    $.ajax({
        type: "get",//方法类型
        url:locHOst+'/config?',
        data:{"SSID":ssid,
            "PSK":pw,},
        dataType:"json",
        success:function(result) {

        },
        error:function (result) {
            $("#text_text").text("Connection Failure");
            //msg('error'+result.sucessen);
        }

    });
    // window.clearInterval(wifitime);
}
function xxxid(obj){
    var id=$(obj).attr("id");
    var user = {};
    user.id =id;
    user.lei=id.substring(0,2);
    $api.setStorage(key,user);
}
function msg(e,a,n) {
    layer.msg(e,{
        time: 3000, //5s后自动关闭
    });
}
function ajaxpost(id,sets) {
    $.ajax({
        type: "get",//方法类型
        url:locHOst+'/set?',
        data:{"setcmd":sets},
        dataType:"json",
        success:function(result) {
           // msg(result.sucessen);
        },
        error:function (result) {
          //  msg('error'+result.sucessen);
        }

    });
} // 通用系统设置
function locajaxpost(id,sets) {
    $.ajax({
        type: "get",//方法类型
        url:locHOst+'/set?',
        data:{"setcmd":sets},
        dataType:"json",
        success:function(result) {
           // msg(result.sucessen);
        },
        error:function (result) {
            msg('error'+result.sucessen);
        }

    });
} // 通用系统设置
function timiSetRt(id,sets) {
    var id=id;
    var sets=sets;
    time=window.setInterval(refreshCount,1000);
    var I=0;
    show();
    function refreshCount() {
        var obj = $api.getStorage('cook');
        var user = obj.email;
        var userid = obj.id;
        var P=obj.p;;
        var L=obj.L;
        var t1=id.substring(2,13);
        var p2=P.substring(2,24);
        var p3=L.substring(8,22);
        var p4=(sets.substring(1,14));
        p4=$.md5(p4);
        var K=$.md5(user+userid+id+P+p2+t1+L+p4);
        $.ajax({
            type: "post",//方法类型
            url:Host+'/ASetRt.php',
            data:{"Set":sets,
                "cid":id,
                "id":userid,
                "user":user,
                "p":P,
                "K":K},
            dataType:"json",
            success:function(result) {
                //msg(result.sucessen);

                if(result.sucessen=='success'){
                    api.hideProgress();
                }

                I=I+1;
                if(I>20){
                    window.clearInterval(time);
                    api.hideProgress();
                    msg('设备没响应',5000);
                }
            },
            error:function (result) {
                msg('error'+result.sucessen);
            }

        });
    }
} //循环调用系统设置
function datestr(t,h,i) {
    var h1=parseInt(h/10);
    h1=0+h1.toString(16);
    var h2=(h%10);
    h2=0+h2.toString(16);
    var i1=parseInt(i/10);
    i1=0+i1.toString(16);
    var i2=(i%10);
    i2=0+i2.toString(16);
    var tmp =h1+h2+i1+i2;
    tmp=t+tmp;
    var cr=CRC.Hexadd(tmp);
    tmp=tmp+cr;
    return tmp;
} //设置时间计算函数
function strtohex(h) {
    var tmp=h*10;
    var ret;
    tmp=parseInt(tmp);
    tmp=tmp.toString(16).toUpperCase();
    if(tmp.length==1){
        ret='000'+tmp;
    }
    if(tmp.length==2){
        ret='00'+tmp;
    }
    if(tmp.length==3){
        ret='0'+tmp;
    }
    if(tmp.length==4){
        ret=tmp;
    }
    if(tmp.length>=5){
        mui.alert('错误')
    }
    return ret;
}//4位1位小数点输入函数
function mdcs(i) {
    var tmp=i*1;
    var ret;
    tmp=tmp.toString(16).toUpperCase();
    if(tmp.length==1){
        ret='000'+tmp;
    }else
    {
        ret='00'+tmp;
    }
    return ret;
}//MPPT老版本电池数量翻译计算
function strtohe2(h) {
    var tmp= h*100;
    var ret;
    tmp=parseInt(tmp);
    tmp=tmp.toString(16).toUpperCase();
    if(tmp.length==1){
        ret='000'+tmp;
    }
    if(tmp.length==2){
        ret='00'+tmp;
    }
    if(tmp.length==3){
        ret='0'+tmp;
    }
    if(tmp.length==4){
        ret=tmp;
    }
    if(tmp.length>=5){
        mui.alert('错误')
    }
    return ret;
}//mppt的校验
function yitilei(l,i,e,a) {
    var tmp='';
    var ret='';

    if(l=='04'){

        if(i=='mppt-dianchishu'){
            tmp='01D00A0000';
            tmp=tmp+mdcs(e);
        }
        if(i=='mppt-chongdiandianya'){
            tmp='01D0220000'
        }
        if(i=='mppt-chongdiandianliu'){
            tmp='01D0250000'
        }
        if(i=='mppt-guoyabaohu'){
            tmp='01D0270000'
        }
        if(i=='mppt-guoyahuifu'){
            tmp='01D0280000'
        }
        if(i=='mppt-diyabaohu'){
            tmp='01D0230000'
        }
        if(i=='mppt-diyahuifudianya'){
            tmp='01D0260000'
        }
    }else{
        if(i=='nb-dianchishu'){
            tmp='01060008'
        }
        if(i=='nb-chongdiandianya'){
            tmp='0106000C'
        }
        if(i=='nb-chongdiandianliu'){
            tmp='0106000E'
        }
        if(i=='nb-dianchibaohu'){
            tmp='01060013'
        }
        if(i=='nb-dianchihuifu'){
            tmp='01060014'
        }
        if(i=='yichongdiandianya'){
            tmp='0106000C'
        }
        if(i=='yinibianqiA'){
            tmp='0106000E'
        }
        if(i=='yiguoyadianya'){
            tmp='01060011'
        }
        if(i=='yiguoyahuifu'){
            tmp='01060012'
        }
        if(i=='yidiyabaohu'){
            tmp='01060013'
        }
        if(i=='yidiyahuifu'){
            tmp='01060014'
        }
        if(i=='yitaiyangnengdianliu'){
            tmp='01060024'
        }

    }
    if(tmp.length==14){
        var cr=CRC.Hexadd(tmp);
        ret=tmp+cr;
    }
    if(tmp.length==10){
        tmp=tmp+strtohe2(e)
        var cr=CRC.Hexadd(tmp);
        ret=tmp+cr;
    }
    if(tmp.length==8){
        if(tmp=='0106000E'|tmp=='0106000E'){
            e=e/10;
        }
        tmp=tmp+strtohex(e);
        var crc=CRC.ToModbusCRC16(tmp,true);
        ret=tmp+crc;
    }

    ajaxpost(a,ret);
    return ret;
}//完整匹配
function locyitilei(l,i,e,a) {
    var tmp='';
    var ret='';

    if(l=='04'){

        if(i=='mppt-dianchishu'){
            tmp='01D00A0000';
            tmp=tmp+mdcs(e);
        }
        if(i=='mppt-chongdiandianya'){
            tmp='01D0220000'
        }
        if(i=='mppt-chongdiandianliu'){
            tmp='01D0250000'
        }
        if(i=='mppt-guoyabaohu'){
            tmp='01D0270000'
        }
        if(i=='mppt-guoyahuifu'){
            tmp='01D0280000'
        }
        if(i=='mppt-diyabaohu'){
            tmp='01D0230000'
        }
        if(i=='mppt-diyahuifudianya'){
            tmp='01D0260000'
        }
    }else{
        if(i=='nb-dianchishu'){
            tmp='01060008'
        }
        if(i=='nb-chongdiandianya'){
            tmp='0106000C'
        }
        if(i=='nb-chongdiandianliu'){
            tmp='0106000E'
        }
        if(i=='nb-dianchibaohu'){
            tmp='01060013'
        }
        if(i=='nb-dianchihuifu'){
            tmp='01060014'
        }
        if(i=='yichongdiandianya'){
            tmp='0106000C'
        }
        if(i=='yinibianqiA'){
            tmp='0106000E'
        }
        if(i=='yiguoyadianya'){
            tmp='01060011'
        }
        if(i=='yiguoyahuifu'){
            tmp='01060012'
        }
        if(i=='yidiyabaohu'){
            tmp='01060013'
        }
        if(i=='yidiyahuifu'){
            tmp='01060014'
        }
        if(i=='yitaiyangnengdianliu'){
            tmp='01060024'
        }

    }
    if(tmp.length==14){
        var cr=CRC.Hexadd(tmp);
        ret=tmp+cr;
    }
    if(tmp.length==10){
        tmp=tmp+strtohe2(e)
        var cr=CRC.Hexadd(tmp);
        ret=tmp+cr;
    }
    if(tmp.length==8){
        if(tmp=='0106000E'|tmp=='0106000E'){
            e=e/10;
        }
        tmp=tmp+strtohex(e);
        var crc=CRC.ToModbusCRC16(tmp,true);
        ret=tmp+crc;
    }

    locajaxpost(a,ret);
    return ret;
}//完整匹配
$(function(){
// 开关
    $(".shuchu").click(function(){
        if (document.getElementById("shuchu").checked==true){
            var user= $api.getStorage(key);
            locajaxpost(user.id,'010600C80001C9F4');
        }else {
            if (document.getElementById("shuchu").checked==false){
                var user= $api.getStorage(key);
                locajaxpost(user.id,'010600C900019834');
            }}});//逆变器开关
    $(".zhiliushuc").click(function(){
        if (document.getElementById("zhiliushuc").checked==true){
            var user= $api.getStorage(key);
            if(user.lei=='04'){
                locajaxpost(user.id,'01C00300000000C4');
            }else{
                locajaxpost(user.id,'010600D80001C831');
            }

        }else {
            if (document.getElementById("zhiliushuc").checked==false){
                var user= $api.getStorage(key);
                if(user.lei=='04'){
                    locajaxpost(user.id,'01C00400000000C5');
                }else {
                    locajaxpost(user.id,'010600D9000199F1');
                }


            }};
    });//一体直流输出
    $(".changguan").click(function(){
        if (document.getElementById("changguan").checked==true){
            var user= $api.getStorage(key);
            locajaxpost(user.id,'01D00C00000001DE');
        }else {
            if (document.getElementById("changguan").checked==false){
                var user= $api.getStorage(key);
                locajaxpost(user.id,'01D00C00000000DD');
            }}
    });//常关
    $(".guangkong").click(function(){
        if (document.getElementById("guangkong").checked==true){
            var btnArray = ['No','Yes'];
            mui.confirm('','Hello MUI', btnArray, function(e) {
                if (e.index == 1) {
                    alert('');
                } else {
                    alert('');
                }
            })
        }else {
            var btnArray = ['No','Yes'];
            mui.confirm('','Hello MUI', btnArray, function(e) {
                if (e.index == 1) {
                    alert('');
                } else {
                    alert('');
                }
            })}
    });//光控
    $(".shikong").click(function(){
        if (document.getElementById("shikong").checked==true){
            var btnArray = ['No','Yes'];
            mui.confirm('','Hello MUI', btnArray, function(e) {
                if (e.index == 1) {
                    alert('');
                } else {
                    alert('M');
                }
            })
        }else {
            var btnArray = ['No','Yes'];
            mui.confirm('','Hello MUI', btnArray, function(e) {
                if (e.index == 1) {
                    alert('');
                } else {
                    alert('');
                }
            })}
    });//时控
    $(".systemshengyin").click(function(){

        if (document.getElementById("systemshengyin").checked==true){
            var user= $api.getStorage(key);
            if(user.lei=='04'){
                locajaxpost(user.id,'01C00500000000C6');
            }else {
                locajaxpost(user.id,'0106000900019808');
            }
            //$('#systemshengyin').prop('checked',true) 按钮赋值
        }else {
            if (document.getElementById("systemshengyin").checked==false){
                var user= $api.getStorage(key);
                if(user.lei=='04'){
                    locajaxpost(user.id,'01C00500000000C6');
                }else {
                    locajaxpost(user.id,'01060009000059C8');
                }


            }
        }});//系统声音OK
// 工作模式
    $("#workinMode").click(function(){
        if(lang==0){
            var workHtml = '<div class="deskDiv"></div>\
			<div class="layerDiv">\
				<ul>\
					<li><span>电池优先</span></li>\
					<li><span>市电优先</span></li>\
				    <li><span>节能模式</span></li>\
				    <li><span>发电模式</span></li>\
				    <li><span>无人模式</span></li>\
				</ul>\
				<div class="cancelBtn">取消</div>\
			</div>';
        }else {
            var workHtml = '<div class="deskDiv"></div>\
			<div class="layerDiv">\
				<ul>\
					<li><span>Line Priority Mode</span></li>\
					<li><span>Battery Priority Mode</span></li>\
				    <li><span>ECO  Mode</span></li>\
				    <li><span>Generator Mode</span></li>\
				    <li><span>Unattended Mode</span></li>\
				</ul>\
				<div class="cancelBtn">cancel</div>\
			</div>';
        }

        $("body").append(workHtml);
        $(".deskDiv,.layerDiv").fadeIn(500);
        $(".layerDiv ul li span").on('click',function(){
            $(".workinMode").html($(this).text());
            var a=document.getElementById("workinMode").innerHTML;

            if(lang==0){
                var btnArray = ['取消','确定'];
                mui.confirm('','提示', btnArray, function(e) {
                    if (e.index == 1) {
                        var user= $api.getStorage(key);
                        var postid=user.id;
                        if(a=='市电优先'){
                            ajaxpost(postid,'0106000A0000A9C8')
                        }
                        if(a=='电池优先'){
                            ajaxpost(postid,'0106000A00016808')
                        }
                        if(a=='节能模式'){
                            ajaxpost(postid,'0106000A00022809')
                        }
                        if(a=='发电模式'){
                            ajaxpost(postid,'0106000A0003E9C9')
                        }
                        if(a=='无人模式'){
                            ajaxpost(postid,'0106000A0004A80B')
                        }
                    } else {
                        var x=document.getElementById("workinMode");
                        x.innerHTML="请选择模式";
                    }
                })
            }else{
                var btnArray = ['No','Yes'];
                mui.confirm('','confirm', btnArray, function(e) {
                    if (e.index == 1) {
                        var user= $api.getStorage(key);
                        var postid=user.id;
                        if(a=='Line Priority Mode'){
                            ajaxpost(postid,'0106000A0000A9C8')
                        }
                        if(a=='Battery Priority Mode'){
                            ajaxpost(postid,'0106000A00016808')
                        }
                        if(a=='ECO  Mode'){
                            ajaxpost(postid,'0106000A00022809')
                        }
                        if(a=='Generator Mode'){
                            ajaxpost(postid,'0106000A0003E9C9')
                        }
                        if(a=='Unattended Mode'){
                            ajaxpost(postid,'0106000A0004A80B')
                        }
                    } else {
                        var x=document.getElementById("workinMode");
                        x.innerHTML="Selection mode";
                    }
                })
            }
            closeLayer();
        });
        // 关闭弹窗
        $(".cancelBtn").on('click',function(){
            closeLayer();
        });
    });//OK
    // 电池类型batteryType
    $("#batteryType").click(function(){

        if(lang==0){
            var batteryHtml = '<div class="deskDiv"></div>\
			<div class="layerDiv">\
				<ul>\
					<li><span>铅酸免维</span></li>\
					<li><span>锂电电池</span></li>\
					<li><span>铅酸液体</span></li>\
                    <li><span>铅酸胶体</span></li>\
				</ul>\
				<div class="cancelBtn">取消</div>\
			</div>';
        }else {
            var batteryHtml = '<div class="deskDiv"></div>\
			<div class="layerDiv">\
				<ul>\
					<li><span>AGM</span></li>\
					<li><span>LI-ON</span></li>\
					<li><span>SLA</span></li>\
                    <li><span>GEL</span></li>\
				</ul>\
				<div class="cancelBtn">cancel</div>\
			</div>';
        }

        $("body").append(batteryHtml);
        $(".deskDiv,.layerDiv").fadeIn(500);
        $(".layerDiv ul li span").on('click',function(){
            $(".batteryType").html($(this).text());
            if(lang==0){
                var a=document.getElementById("batteryType").innerHTML;
                var btnArray = ['取消','确定'];
                mui.confirm('','提示', btnArray, function(e) {
                    if (e.index == 1) {
                        var user= $api.getStorage(key);
                        var postid=user.id;
                        if (user.lei=='04'){
                            if(a=='铅酸免维'){
                                ajaxpost(postid,'01D00900000000DA')
                            }
                            if(a=='锂电电池'){
                                ajaxpost(postid,'01D00900000003DD')
                            }
                            if(a=='铅酸液体'){
                                ajaxpost(postid,'01D00900000002DC')
                            }
                            if(a=='铅酸胶体'){
                                ajaxpost(postid,'01D00900000001DB')
                            }
                        }else{
                            if(a=='铅酸免维'){
                                ajaxpost(postid,'0106000B000139C8')
                            }
                            if(a=='锂电电池'){
                                ajaxpost(postid,'0106000B0003B809')
                            }
                            if(a=='铅酸液体'){
                                ajaxpost(postid,'0106000B0000F808')
                            }
                            if(a=='铅酸胶体'){
                                ajaxpost(postid,'0106000B000279C9')
                            }}

                    } else {
                        var x=document.getElementById("batteryType");
                        x.innerHTML="请选择模式";
                    }
                })
                closeLayer();
            }else {
                var a=document.getElementById("batteryType").innerHTML;
                var btnArray = ['No','Yes'];
                mui.confirm('','confirm', btnArray, function(e) {
                    if (e.index == 1) {
                        var user= $api.getStorage(key);
                        var postid=user.id;
                        if (user.lei=='04'){
                            if(a=='AGM'){
                                ajaxpost(postid,'01D00900000000DA')
                            }
                            if(a=='LI-ON'){
                                ajaxpost(postid,'01D00900000003DD')
                            }
                            if(a=='SLA'){
                                ajaxpost(postid,'01D00900000002DC')
                            }
                            if(a=='GEL'){
                                ajaxpost(postid,'01D00900000001DB')
                            }
                        }else{
                            if(a=='AGM'){
                                ajaxpost(postid,'0106000B000139C8')
                            }
                            if(a=='LI-ON'){
                                ajaxpost(postid,'0106000B0003B809')
                            }
                            if(a=='SLA'){
                                ajaxpost(postid,'0106000B0000F808')
                            }
                            if(a=='GEL'){
                                ajaxpost(postid,'0106000B000279C9')
                            }}

                    } else {
                        var x=document.getElementById("batteryType");
                        x.innerHTML="Selection mode";
                    }
                })
                closeLayer();
            }

        });
        // 关闭弹窗
        $(".cancelBtn").on('click',function(){
            closeLayer();
        });
    });//OK
    // 警告音设置
});
function exit() {
    api.closeWin();
}//退出
// 打开新window
function openwindow(name,url){
    api.openWin({
        name: name,
        url: url
    });
};
// 关闭Window
function closeWin(){
    api.closeWin();
};
function closeWinname(name) {
    setTimeout(function () {
        api.closeWin({
            name: name
        });
    }, 100);

};
function closeLayer(){
    $(".deskDiv,.layerDiv,.prompt").fadeOut();
    setTimeout(function(){
        $(".deskDiv,.layerDiv,.prompt").remove();
    },200);
}
function edit(element) {
    var tmp;
    if(lang==0){
        var	btnArray = ['确定','取消'];
        tmp='提示'
    }else{
        tmp='Tips'
        var	btnArray = ['Yes','No'];
    }
    mui.prompt('',element.placeholder,tmp,btnArray,function(e){
        if(e.index==0){
            var user= $api.getStorage(key);
            var a=user.id;
            var lei=user.lei;
            if (e.value.length>0){
                document.getElementById(element.id).value=e.value;
                yitilei(lei,element.id,e.value,a);

                //测试
            }else {
                mui.alert('请输入')
            }

        }else {
            closeWin;
        }
    });
}
function locedit(element) {
    var tmp;
    if(lang==0){
        var	btnArray = ['确定','取消'];
        tmp='提示'
    }else{
        tmp='Tips'
        var	btnArray = ['Yes','No'];
    }
    mui.prompt('',element.placeholder,tmp,btnArray,function(e){
        if(e.index==0){
            var user= $api.getStorage(key);
            var a=user.id;
            var lei=user.lei;
            if (e.value.length>0){
                document.getElementById(element.id).value=e.value;
                locyitilei(lei,element.id,e.value,a);

                //测试
            }else {
                mui.alert('请输入')
            }

        }else {
            closeWin;
        }
    });
}
