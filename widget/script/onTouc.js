/*ontouchstart="gtouchstart(this)"
 ontouchmove="gtouchmove()"
 ontouchend="gtouchend()"
 */
var timeOutEvent = 0;
var ob='';



function gtouchstart(obj) {
    ob=obj;
    clearInterval(timeOutEvent);
    timeOutEvent = 0;
    timeOutEvent = setTimeout("longPress()",3000);

    return false;
};
function gtouchend() {

    // windows.clearTimeout(timeOutEvent);
    //alert('手动松开？');
    clearInterval(timeOutEvent);
    timeOutEvent = 0;
    if(timeOutEvent!=0){
        //  alert('单击执行代码区');
    }
    return false;
};
function gtouchmove() {
    clearInterval(timeOutEvent);
    timeOutEvent = 0;
    //   alert('单击未松开直接滑动的执行代码区，默认取消任何操作');
};


function longPress(){
    var id = $(ob).attr("id");
    ob='';
    clearInterval(timeOutEvent);
    timeOutEvent = 0;

    // alert(id);
    if(lang==0){
        var btnArray = ['取消','确定'];
        var tis='提示';
        var text='解除绑定？';
        var showtext='请稍候....';
    }else{
        var btnArray = ['NO','Yes'];
        var tis='tis';
        var text='Unbind？';
        var showtext='please moment....';
    }
    mui.confirm(text+id,tis,btnArray, function(e) {
        if (e.index == 1) {
            delmach(id);
            show(showtext)
        } else {
        }
    })
    clearInterval(timeOutEvent);
    timeOutEvent = 0;
}