
let toast =function(msg, type = 0) {
	uni.showToast({title:msg,icon:type == 1 ? "success" : (type == 2 ? "error" : "none")})
}



const go_back	=	(tm = 1) => {
	setTimeout( () => {
		uni.navigateBack()
	}, tm * 1000)
}


export { toast, go_back}   