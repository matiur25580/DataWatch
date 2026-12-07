export function isTransactionUnavailable(error:unknown):boolean{
 const value=error as {code?:number|string;codeName?:string;message?:string};
 if(value?.code===20||value?.code==="20"||value?.codeName==="IllegalOperation")return true;
 const message=typeof value?.message==="string"?value.message:"";
 return /Transaction numbers are only allowed|transactions are not supported|does not support transactions|replica set.*transaction|mongos/i.test(message);
}
